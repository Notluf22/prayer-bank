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

  const { prayerId } = body
  if (!prayerId) return NextResponse.json({ error: 'Missing prayerId' }, { status: 400 })

  // Fetch prayer and user credits in parallel
  const [prayerRes, profileRes] = await Promise.all([
    supabase
      .from('prayers')
      .select('id, credit_value, depositor_id')
      .eq('id', prayerId)
      .eq('status', 'available')
      .single(),
    supabase.from('profiles').select('credits').eq('id', user.id).single(),
  ])

  const prayer = prayerRes.data
  const profile = profileRes.data

  if (!prayer) {
    return NextResponse.json({ error: 'Prayer not found or already withdrawn' }, { status: 404 })
  }
  if (!profile || profile.credits < prayer.credit_value) {
    return NextResponse.json({ error: 'Not enough credits' }, { status: 400 })
  }

  // Atomically claim the available prayer
  const { data: claimed, error: prayerError } = await supabase
    .from('prayers')
    .update({ status: 'withdrawn', withdrawn_by: user.id })
    .eq('id', prayerId)
    .eq('status', 'available')
    .select('id')
    .single()

  if (prayerError || !claimed) {
    return NextResponse.json(
      { error: 'Prayer was already claimed by someone else. Please try again.' },
      { status: 409 }
    )
  }

  // Deduct credits
  const { error: creditError } = await supabase.rpc('deduct_credits', {
    user_id: user.id,
    amount: Number(prayer.credit_value),
  })
  if (creditError) return NextResponse.json({ error: creditError.message }, { status: 500 })

  // Log transaction and increment depositor sparks in parallel
  await Promise.all([
    supabase.from('transactions').insert({
      user_id: user.id,
      type: 'withdraw',
      prayer_id: prayerId,
      amount: -prayer.credit_value,
    }),
    supabase.rpc('increment_sparks', { user_id: prayer.depositor_id }),
  ])

  revalidatePath('/dashboard', 'layout')
  return NextResponse.json({ success: true })
}
