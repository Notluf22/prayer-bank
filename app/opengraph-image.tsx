import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Prayer Bank — A Treasury of Faith'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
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
          background: 'linear-gradient(135deg, #120b18 0%, #241733 50%, #1a1224 100%)',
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
            border: '2px solid rgba(232, 208, 138, 0.35)',
            borderRadius: '28px',
            display: 'flex',
          }}
        />
        <div
          style={{
            fontSize: 22,
            letterSpacing: '0.35em',
            color: '#e8d08a',
            textTransform: 'uppercase',
            marginBottom: 24,
            display: 'flex',
          }}
        >
          ✦ A TREASURY OF FAITH ✦
        </div>
        <div
          style={{
            fontSize: 82,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 22,
            display: 'flex',
          }}
        >
          Prayer Bank
        </div>
        <div
          style={{
            fontSize: 32,
            fontStyle: 'italic',
            color: '#e8d08a',
            textAlign: 'center',
            maxWidth: 820,
            lineHeight: 1.4,
            display: 'flex',
          }}
        >
          &ldquo;What is sweeter than telling &lsquo;I Love you&rsquo;? I prayed for you.&rdquo;
        </div>
        <div
          style={{
            fontSize: 20,
            color: 'rgba(224, 216, 235, 0.65)',
            marginTop: 42,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            display: 'flex',
          }}
        >
          Deposit · Receive · Gift · Adore
        </div>
      </div>
    ),
    { ...size }
  )
}
