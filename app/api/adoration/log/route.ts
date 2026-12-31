import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

export async function POST(request: Request) {
  const supabase = createClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    request.json(),
  ])
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { durationMinutes } = body
  if (
    typeof durationMinutes !== 'number' ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 240
  ) {
    return NextResponse.json(
      { error: 'Duration must be a whole number between 1 and 240 minutes per session.' },
      { status: 400 }
    )
  }

  // Calculate credits on the server to avoid front-end manipulation
  // Rate: 8 credits per hour (0.1333 credits per minute)
  const creditsEarned = Math.round(durationMinutes * (8 / 60) * 100) / 100

  // 1. Fetch user's profile to get country
  const { data: profile } = await supabase
    .from('profiles')
    .select('country')
    .eq('id', user.id)
    .single()

  // 2. Log adoration session, deposit prayer, and award credits in parallel
  const [sessionRes, prayerRes, profileRes] = await Promise.all([
    supabase.from('adoration_sessions').insert({
      user_id: user.id,
      duration_minutes: durationMinutes,
      credits_earned: creditsEarned,
    }),
    supabase.from('prayers').insert({
      depositor_id: user.id,
      type: 'adoration',
      intention: 'Offered in Perpetual Eucharistic Adoration',
      offered_for: 'Anyone who needs it',
      credit_value: creditsEarned,
      status: 'available',
      country: profile?.country ?? null,
    }),
    supabase.rpc('add_credits', {
      user_id: user.id,
      amount: creditsEarned,
    }),
  ])

  const firstError = sessionRes.error || prayerRes.error || profileRes.error
  if (firstError) {
    return NextResponse.json({ error: firstError.message }, { status: 500 })
  }

  revalidatePath('/dashboard', 'layout')

  return NextResponse.json({
    success: true,
    durationMinutes,
    creditsEarned,
  })
}
