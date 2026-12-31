'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/lib/LanguageContext'
import { translations } from '@/lib/translations'
import { useUserProfile } from '@/lib/UserProfileContext'

export interface Need {
  id: string
  user_id: string
  intention: string
  status: string
  created_at: string
  user?: { display_name: string } | null
}

const VULGAR_WORDS = ['badword1', 'badword2', 'vulgar', 'inappropriate']
const PAGE_SIZE = 20

const UNIVERSAL_INTENTIONS = [
  { id: 'peace', intentionKey: 'constant_req_peace', emoji: '🕊️' },
  { id: 'pope', intentionKey: 'constant_req_pope', emoji: '👑' },
  { id: 'souls', intentionKey: 'constant_req_souls', emoji: '📿' },
  { id: 'vocations', intentionKey: 'constant_req_vocations', emoji: '🕯️' },
  { id: 'sick', intentionKey: 'constant_req_sick', emoji: '❤️' },
] as const

function isSafe(text: string) {
  const lower = text.toLowerCase()
  return !VULGAR_WORDS.some((word) => lower.includes(word))
}

export default function NeedsClient({ initialNeeds }: { initialNeeds: Need[] }) {
  const { userId, profile } = useUserProfile()
  const [needs, setNeeds] = useState<Need[]>(initialNeeds)
  const [hasMore, setHasMore] = useState(initialNeeds.length === PAGE_SIZE)
  const [newNeed, setNewNeed] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { language } = useLanguage()
  const t = translations[language]
  const trackingClass = language === 'ml' ? '' : 'tracking-widest'

  async function handleLoadMore() {
    setLoadingMore(true)
    const supabase = createClient()
    const from = needs.length
    const to = from + PAGE_SIZE - 1
    const { data, error: fetchErr } = await supabase
      .from('needs')
      .select('id, user_id, intention, status, created_at, user:profiles!user_id(display_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .range(from, to)

    setLoadingMore(false)
    if (fetchErr) {
      setError(fetchErr.message)
      return
    }
    const nextRows = (data as unknown as Need[]) ?? []
    setNeeds((prev) => [...prev, ...nextRows])
    setHasMore(nextRows.length === PAGE_SIZE)
  }

  async function handlePost(e: React.FormEvent) {
    e.preventDefault()
    if (!newNeed.trim()) return
    setError('')

    if (!isSafe(newNeed)) {
      setError('Please keep the Needs Wall sacred and respectful.')
      return
    }

    setPosting(true)
    const supabase = createClient()
    const intentionText = newNeed.trim()
    const tempId = `temp-${Date.now()}`

    const optimisticNeed: Need = {
      id: tempId,
      user_id: userId,
      intention: intentionText,
      status: 'pending',
      created_at: new Date().toISOString(),
      user: { display_name: profile?.display_name || 'You' },
    }
    setNeeds((prev) => [optimisticNeed, ...prev])
    setNewNeed('')

    const { data: inserted, error: postError } = await supabase
      .from('needs')
      .insert({ user_id: userId, intention: intentionText })
      .select('id, user_id, intention, status, created_at')
      .single()

    setPosting(false)
    if (!postError && inserted) {
      setNeeds((prev) =>
        prev.map((n) => (n.id === tempId ? { ...optimisticNeed, ...inserted } : n))
      )
    } else {
      setError(postError?.message || 'Failed to post request')
      setNeeds((prev) => prev.filter((n) => n.id !== tempId))
      setNewNeed(intentionText)
    }
  }

  async function handleCommit(need: Need) {
    const supabase = createClient()
    await supabase.from('needs').update({ status: 'praying' }).eq('id', need.id)
    router.push(`/dashboard/deposit?needId=${need.id}&intention=${encodeURIComponent(need.intention)}`)
  }

  async function handleReport(id: string) {
    if (!confirm('Are you sure you want to report this prayer request for inappropriate content?')) return
    setNeeds((prev) => prev.filter((n) => n.id !== id))
    await fetch('/api/report_need', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ needId: id }),
    })
    alert('Thank you. The request has been reported and removed from your view.')
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="font-serif text-3xl font-semibold text-ink dark:text-white">{t.needs}</h1>
        <p className="font-serif italic text-gray-500 dark:text-gray-400 mt-1">{t.post_burden}</p>
      </div>

      <form onSubmit={handlePost} className="mb-10 bg-white/50 dark:bg-white/5 p-6 rounded-2xl border border-gold/10 shadow-lg">
        <label className={`text-xs font-bold uppercase ${trackingClass} text-gold block mb-3 text-center`}>
          {t.request_prayer}
        </label>
        <textarea
          value={newNeed}
          onChange={(e) => setNewNeed(e.target.value)}
          placeholder="..."
          className="w-full bg-white dark:bg-ink border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-gold dark:text-white resize-none shadow-inner"
          rows={3}
        />
        <button
          type="submit"
          disabled={posting || !newNeed.trim()}
          className="w-full mt-3 btn-gold py-3 rounded-xl font-serif text-lg disabled:opacity-50 active:scale-[0.98] transition-transform hover:scale-[1.01] hover:shadow-xl"
        >
          {posting ? '...' : t.post_wall}
        </button>
        {error && (
          <p className={`text-center text-red-400 text-[10px] mt-2 font-bold uppercase ${trackingClass}`}>
            {error}
          </p>
        )}
      </form>

      {/* Universal Intentions Section */}
      <div className="mb-10 space-y-4">
        <h2 className={`text-xs font-bold uppercase ${trackingClass} text-gold/80 flex items-center gap-2`}>
          <span>✦</span> {t.universal_intentions} <span>✦</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {UNIVERSAL_INTENTIONS.map((req) => {
            const intentionText = t[req.intentionKey] as string
            return (
              <div
                key={req.id}
                className="relative rounded-2xl p-4 bg-gold/5 dark:bg-gold/10 border border-gold/20 shadow-sm flex flex-col justify-between gap-4 hover:border-gold/40 hover:bg-gold/10 dark:hover:bg-gold/20 transition-all duration-300 group hover:scale-[1.01]"
              >
                <div className="flex gap-3">
                  <span className="text-2xl group-hover:scale-110 transition-transform duration-300">
                    {req.emoji}
                  </span>
                  <div>
                    <p className="font-serif italic text-sm text-ink dark:text-gray-200 leading-snug">
                      &ldquo;{intentionText}&rdquo;
                    </p>
                  </div>
                </div>
                <div className="flex justify-end mt-2 border-t border-gold/10 pt-3">
                  <button
                    onClick={() => router.push(`/dashboard/deposit?intention=${encodeURIComponent(intentionText)}`)}
                    className="bg-ink dark:bg-white/10 text-white dark:text-gold px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-ink transition-all active:scale-95 shadow-sm"
                  >
                    {t.praying_for_this}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className={`text-xs font-bold uppercase ${trackingClass} text-gray-400 mb-2`}>
          {t.pending_needs}
        </h2>
        {needs.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-3xl flex flex-col items-center justify-center space-y-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gold/50">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M12 8v4" />
              <path d="M12 16h.01" />
            </svg>
            <p className="text-gray-400 italic font-serif text-lg">{t.wall_empty}</p>
          </div>
        ) : (
          needs.map((need) => (
            <div
              key={need.id}
              className="card-gold rounded-2xl p-5 shadow-md flex flex-col gap-4 group hover:border-gold/40 transition-all active:scale-[0.99]"
              style={{ contentVisibility: 'auto', containIntrinsicSize: '120px' }}
            >
              <div>
                <p className="font-serif italic text-lg text-ink dark:text-gray-200 leading-snug text-balance">
                  &ldquo;{need.intention}&rdquo;
                </p>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-[10px] text-gray-400">
                  {new Date(need.created_at).toLocaleDateString()}
                </span>
                <div className="flex gap-2 items-center">
                  <button
                    onClick={() => handleReport(need.id)}
                    className="text-gray-400 hover:text-red-400 px-3 py-1.5 rounded-lg text-xs transition-colors"
                    title="Report inappropriate content"
                  >
                    ⚑
                  </button>
                  <button
                    onClick={() => handleCommit(need)}
                    className="bg-ink dark:bg-white/10 text-white dark:text-gold px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-ink transition-all active:scale-95 hover:scale-105 hover:shadow-lg"
                  >
                    {t.praying_for_this}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        {hasMore && (
          <div className="text-center mt-8">
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="px-6 py-2 rounded-xl border border-gold/30 text-gold text-xs font-bold uppercase tracking-widest hover:bg-gold/10 transition-colors disabled:opacity-50"
            >
              {loadingMore ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
