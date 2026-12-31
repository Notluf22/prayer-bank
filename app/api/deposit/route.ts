import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { PRAYER_TYPES } from '@/lib/types'

const MULTIPLIABLE_TYPES = new Set(['hail_mary', 'our_father', 'divine_mercy', 'holy_rosary'])
const MAX_MULTIPLIER = 500

export async function POST(request: Request) {
  const supabase = createClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    request.json(),
  ])
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { type, multiplier: rawMultiplier, intention, offeredFor, needId } = body
  if (!type || !offeredFor) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Strictly validate prayer type and compute creditValue on the server
  const prayerDef = PRAYER_TYPES.find((p) => p.id === type)
  if (!prayerDef) {
    return NextResponse.json({ error: 'Invalid prayer type' }, { status: 400 })
  }

  const parsedMultiplier = rawMultiplier === undefined ? 1 : Number(rawMultiplier)
  if (
    !Number.isInteger(parsedMultiplier) ||
    parsedMultiplier < 1 ||
    parsedMultiplier > MAX_MULTIPLIER
  ) {
    return NextResponse.json(
      { error: `Multiplier must be a whole number between 1 and ${MAX_MULTIPLIER}.` },
      { status: 400 }
    )
  }
  const safeMultiplier = MULTIPLIABLE_TYPES.has(prayerDef.id) ? parsedMultiplier : 1
  const creditValue = Number((prayerDef.creditValue * safeMultiplier).toFixed(2))

  // Single profile lookup for both country and credits
  const { data: profile } = await supabase
    .from('profiles')
    .select('country, credits')
    .eq('id', user.id)
    .single()

  if (needId) {
    if (!profile || profile.credits < creditValue) {
      return NextResponse.json(
        { error: 'Not enough grace credits to offer this prayer.' },
        { status: 400 }
      )
    }

    // Deduct credits first so fulfillment never runs if balance is insufficient
    const { error: creditError } = await supabase.rpc('deduct_credits', {
      user_id: user.id,
      amount: creditValue,
    })
    if (creditError) return NextResponse.json({ error: creditError.message }, { status: 500 })

    // Fulfill need and log transaction in parallel
    await Promise.all([
      supabase
        .from('needs')
        .update({ status: 'fulfilled', prayed_by: user.id })
        .eq('id', needId)
        .eq('status', 'pending'),
      supabase.from('transactions').insert({
        user_id: user.id,
        type: 'withdraw',
        prayer_id: null,
        amount: -creditValue,
      }),
    ])
  } else {
    // Normal flow: insert to bank, then credit user
    const { error: prayerError } = await supabase.from('prayers').insert({
      depositor_id: user.id,
      type: prayerDef.id,
      intention: typeof intention === 'string' && intention.trim() ? intention.trim().slice(0, 500) : null,
      offered_for: String(offeredFor).slice(0, 120),
      credit_value: creditValue,
      status: 'available',
      country: profile?.country ?? null,
    })
    if (prayerError) return NextResponse.json({ error: prayerError.message }, { status: 500 })

    const { error: profileError } = await supabase.rpc('add_credits', {
      user_id: user.id,
      amount: creditValue,
    })
    if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  revalidatePath('/dashboard', 'layout')
  return NextResponse.json({ success: true, creditValue })
}
