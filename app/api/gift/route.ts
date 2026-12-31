import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { customAlphabet } from 'nanoid'

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 12)

function generateCode(): string {
  const id = nanoid()
  return `${id.slice(0, 5)}-${id.slice(5, 9)}-${id.slice(9)}`
}

export async function POST(request: Request) {
  const supabase = createClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    request.json(),
  ])
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { type, creditAmount, prayerId: initialPrayerId, prayerType, giftMessage, cardImage } = body
  let resolvedPrayerId: string | null = initialPrayerId || null
  let creditsDeducted = 0

  const code = generateCode()
  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/gift/${code}`

  if (type === 'credits') {
    if (!creditAmount || creditAmount <= 0) {
      return NextResponse.json({ error: 'Invalid credit amount' }, { status: 400 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', user.id)
      .single()

    if (!profile || profile.credits < creditAmount) {
      return NextResponse.json({ error: 'Not enough credits' }, { status: 400 })
    }

    const { error: deductError } = await supabase.rpc('deduct_credits', {
      user_id: user.id,
      amount: Number(creditAmount),
    })
    if (deductError) return NextResponse.json({ error: deductError.message }, { status: 500 })
    creditsDeducted = Number(creditAmount)
  } else if (type === 'prayer') {
    if (prayerType && !resolvedPrayerId) {
      // Single-hop flow: draw, claim, and gift a prayer in one API call
      const [prayersRes, profileRes] = await Promise.all([
        supabase
          .from('prayers')
          .select('id, credit_value, depositor_id')
          .eq('status', 'available')
          .eq('type', prayerType)
          .limit(50),
        supabase.from('profiles').select('credits').eq('id', user.id).single(),
      ])

      const candidates = prayersRes.data
      const profile = profileRes.data
      if (!candidates || candidates.length === 0) {
        return NextResponse.json(
          { error: 'No prayers of this type are available right now.' },
          { status: 404 }
        )
      }

      const selected = candidates[Math.floor(Math.random() * candidates.length)]
      if (!profile || profile.credits < selected.credit_value) {
        return NextResponse.json({ error: 'Not enough credits' }, { status: 400 })
      }

      const { data: claimed, error: claimErr } = await supabase
        .from('prayers')
        .update({ status: 'gifted', withdrawn_by: user.id, gifted_via: code })
        .eq('id', selected.id)
        .eq('status', 'available')
        .select('id')
        .single()

      if (claimErr || !claimed) {
        return NextResponse.json(
          { error: 'Could not claim the prayer. Please try again.' },
          { status: 409 }
        )
      }

      const { error: deductError } = await supabase.rpc('deduct_credits', {
        user_id: user.id,
        amount: Number(selected.credit_value),
      })
      if (deductError) return NextResponse.json({ error: deductError.message }, { status: 500 })

      creditsDeducted = Number(selected.credit_value)
      resolvedPrayerId = selected.id

      // Log withdrawal transaction and increment depositor sparks in parallel with gift insert
      const [giftRes] = await Promise.all([
        supabase.from('gift_cards').insert({
          code,
          type,
          credit_amount: null,
          prayer_id: resolvedPrayerId,
          from_user_id: user.id,
          gift_message: giftMessage || null,
          card_image: cardImage || null,
        }),
        supabase.from('transactions').insert({
          user_id: user.id,
          type: 'withdraw',
          prayer_id: resolvedPrayerId,
          amount: -selected.credit_value,
        }),
        supabase.rpc('increment_sparks', { user_id: selected.depositor_id }),
      ])

      if (giftRes.error) {
        return NextResponse.json({ error: giftRes.error.message }, { status: 500 })
      }

      revalidatePath('/dashboard', 'layout')
      return NextResponse.json({ code, shareUrl, creditsDeducted })
    }

    // Legacy flow: gifting an already-withdrawn prayerId
    if (!resolvedPrayerId) {
      return NextResponse.json({ error: 'Missing prayerId' }, { status: 400 })
    }
    const { data: prayer } = await supabase
      .from('prayers')
      .select('id')
      .eq('id', resolvedPrayerId)
      .eq('withdrawn_by', user.id)
      .single()
    if (!prayer) {
      return NextResponse.json({ error: 'Prayer not found or not yours to gift' }, { status: 404 })
    }
  } else {
    return NextResponse.json({ error: 'Invalid gift type' }, { status: 400 })
  }

  const { error: giftError } = await supabase.from('gift_cards').insert({
    code,
    type,
    credit_amount: type === 'credits' ? creditAmount : null,
    prayer_id: type === 'prayer' ? resolvedPrayerId : null,
    from_user_id: user.id,
    gift_message: giftMessage || null,
    card_image: cardImage || null,
  })
  if (giftError) return NextResponse.json({ error: giftError.message }, { status: 500 })

  if (type === 'prayer' && resolvedPrayerId) {
    await supabase
      .from('prayers')
      .update({ status: 'gifted', gifted_via: code })
      .eq('id', resolvedPrayerId)
  }

  revalidatePath('/dashboard', 'layout')
  return NextResponse.json({ code, shareUrl, creditsDeducted })
}
