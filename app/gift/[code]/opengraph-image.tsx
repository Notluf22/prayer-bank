import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { PRAYER_TYPES } from '@/lib/types'

export const alt = 'A Spiritual Blessing for You — Prayer Bank'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function GiftOpenGraphImage({
  params,
}: {
  params: { code: string }
}) {
  const supabase = createClient()
  const { data: gift } = await supabase
    .from('gift_cards')
    .select('type, credit_amount, gift_message, prayer:prayers(type), from_user:profiles!from_user_id(display_name, is_anonymous)')
    .eq('code', params.code.toUpperCase())
    .single()

  const fromUser = Array.isArray(gift?.from_user) ? gift?.from_user[0] : gift?.from_user
  const sender =
    fromUser && !fromUser.is_anonymous && fromUser.display_name
      ? fromUser.display_name
      : 'a friend'

  const prayerRow = Array.isArray(gift?.prayer) ? gift?.prayer[0] : gift?.prayer
  const prayerMeta = prayerRow
    ? PRAYER_TYPES.find((p) => p.id === prayerRow.type)
    : null

  const headline =
    gift?.type === 'credits' && gift.credit_amount
      ? `${gift.credit_amount} Grace Credits`
      : prayerMeta
        ? `${prayerMeta.name} Offered for You`
        : 'A Sacred Blessing Awaits'

  const snippet = gift?.gift_message
    ? `"${gift.gift_message.slice(0, 120)}${gift.gift_message.length > 120 ? '…' : ''}"`
    : 'Open your sealed blessing card on Prayer Bank.'

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(145deg, #0b0d17 0%, #1e142d 50%, #2a1a12 100%)',
          color: '#faf6ef',
          padding: '64px',
          position: 'relative',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '28px',
            border: '2px solid rgba(232, 208, 138, 0.4)',
            borderRadius: '28px',
            display: 'flex',
          }}
        />
        <div
          style={{
            fontSize: 22,
            letterSpacing: '0.32em',
            color: '#e8d08a',
            textTransform: 'uppercase',
            marginBottom: 20,
            display: 'flex',
          }}
        >
          ✦ SACRED OFFERING FROM {sender.toUpperCase()} ✦
        </div>
        <div
          style={{
            fontSize: 66,
            fontWeight: 700,
            color: '#ffffff',
            textAlign: 'center',
            marginBottom: 24,
            display: 'flex',
          }}
        >
          {headline}
        </div>
        <div
          style={{
            fontSize: 30,
            fontStyle: 'italic',
            color: '#f3e3b3',
            textAlign: 'center',
            maxWidth: 860,
            lineHeight: 1.45,
            display: 'flex',
          }}
        >
          {snippet}
        </div>
        <div
          style={{
            fontSize: 18,
            color: 'rgba(224, 216, 235, 0.65)',
            marginTop: 44,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            display: 'flex',
          }}
        >
          PRAYER BANK · TAP TO BREAK SEAL &amp; CLAIM
        </div>
      </div>
    ),
    { ...size }
  )
}
