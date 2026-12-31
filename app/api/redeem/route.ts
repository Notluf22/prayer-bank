import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

export async function POST(request: Request) {
  const supabase = createClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    request.json(),
  ])
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { code } = body
  if (!code) return NextResponse.json({ error: 'Missing code' }, { status: 400 })
  const normalizedCode = code.trim().toUpperCase()

  // Look up gift card
  const { data: gift } = await supabase
    .from('gift_cards')
    .select('*, prayer:prayers(id, type, intention)')
    .eq('code', normalizedCode)
    .single()

  if (!gift) return NextResponse.json({ error: 'Gift card not found' }, { status: 404 })
  if (gift.redeemed_by) return NextResponse.json({ error: 'This gift has already been redeemed' }, { status: 400 })
  if (gift.from_user_id === user.id) return NextResponse.json({ error: 'You cannot redeem your own gift card' }, { status: 400 })

  // Atomically mark as redeemed
  const { data: redeemedRow, error: redeemError } = await supabase
    .from('gift_cards')
    .update({ redeemed_by: user.id, redeemed_at: new Date().toISOString() })
    .eq('code', normalizedCode)
    .is('redeemed_by', null)
    .select('id')
    .single()

  if (redeemError || !redeemedRow) {
    return NextResponse.json({ error: 'This gift has already been redeemed' }, { status: 409 })
  }

  // Add credits or transfer prayer
  if (gift.type === 'credits' && gift.credit_amount) {
    const [creditRes] = await Promise.all([
      supabase.rpc('add_credits', {
        user_id: user.id,
        amount: gift.credit_amount,
      }),
      supabase.from('transactions').insert({
        user_id: user.id,
        type: 'gift_received',
        amount: gift.credit_amount,
      }),
    ])
    if (creditRes.error) return NextResponse.json({ error: creditRes.error.message }, { status: 500 })

    revalidatePath('/dashboard', 'layout')
    return NextResponse.json({ type: 'credits', credits: gift.credit_amount })
  }

  if (gift.type === 'prayer' && gift.prayer) {
    await supabase
      .from('prayers')
      .update({ withdrawn_by: user.id, status: 'withdrawn' })
      .eq('id', gift.prayer.id)

    revalidatePath('/dashboard', 'layout')
    return NextResponse.json({
      type: 'prayer',
      prayer: { type: gift.prayer.type, intention: gift.prayer.intention },
    })
  }

  revalidatePath('/dashboard', 'layout')
  return NextResponse.json({ error: 'Unknown gift type' }, { status: 400 })
}
