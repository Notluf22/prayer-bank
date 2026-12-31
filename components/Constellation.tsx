'use client'
import { useMemo, useState } from 'react'

const EMPTY_PRAYERS: any[] = []
const MAX_STARS = 120

// Deterministic pseudo-random helper so star positions stay stable across renders
function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

export default function Constellation({
  sparks,
  prayers = EMPTY_PRAYERS,
}: {
  sparks: number
  prayers?: any[]
}) {
  const [hoveredStar, setHoveredStar] = useState<any | null>(null)

  const stars = useMemo(() => {
    const count = Math.min(sparks, MAX_STARS)
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      x: seeded(i, 1) * 90 + 5,
      y: seeded(i, 2) * 90 + 5,
      size: seeded(i, 3) * 2 + 1,
      delay: seeded(i, 4) * 5,
      opacity: seeded(i, 5) * 0.5 + 0.3,
      prayer: prayers[i] || null,
    }))
  }, [sparks, prayers])

  if (sparks === 0) return null

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-auto z-0 group/constellation">
      <div className="absolute inset-0 bg-gradient-to-b from-ink/20 to-transparent pointer-events-none"></div>
      {stars.map((star) => (
        <div
          key={star.id}
          className="absolute rounded-full bg-gold animate-pulse-subtle hover:scale-150 transition-transform cursor-help z-10"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size * 2}px`,
            height: `${star.size * 2}px`,
            opacity: star.opacity,
            animationDelay: `${star.delay}s`,
            boxShadow: `0 0 ${star.size * 3}px rgba(212, 175, 55, 0.8)`,
          }}
          onMouseEnter={() => setHoveredStar(star)}
          onMouseLeave={() => setHoveredStar(null)}
        />
      ))}

      {hoveredStar?.prayer && (
        <div
          className="absolute z-20 pointer-events-none transition-opacity duration-300 bg-ink/90 backdrop-blur-sm border border-gold/30 rounded-lg p-3 text-left w-48 shadow-xl"
          style={{
            left: `calc(${hoveredStar.x}% + 10px)`,
            top: `calc(${hoveredStar.y}% - 20px)`,
          }}
        >
          <p className="text-[10px] text-gold uppercase tracking-widest font-bold mb-1">
            A grace received
          </p>
          <p className="text-white text-xs italic line-clamp-3">
            &ldquo;{hoveredStar.prayer.intention || `A prayer for ${hoveredStar.prayer.offered_for}`}&rdquo;
          </p>
        </div>
      )}
    </div>
  )
}
