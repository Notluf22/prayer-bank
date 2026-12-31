'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/lib/LanguageContext'
import { useUserProfile } from '@/lib/UserProfileContext'
import { useToast } from '@/components/ToastProvider'

export interface Need {
  id: string
  user_id: string
  intention: string
  status: string
  created_at: string
}

const PAGE_SIZE = 20

const BLOCKED_PATTERNS = [
  /\b(fuck|shit|bitch|asshole|bastard|cunt|dick|slut|whore|porn|xxx|nigger|faggot)\b/i,
  /(https?:\/\/|www\.|t\.me\/|bit\.ly\/)/i,
]

const UNIVERSAL_INTENTIONS = [
  { id: 'peace', intentionKey: 'constant_req_peace', emoji: '🕊️' },
  { id: 'pope', intentionKey: 'constant_req_pope', emoji: '👑' },
  { id: 'souls', intentionKey: 'constant_req_souls', emoji: '📿' },
  { id: 'vocations', intentionKey: 'constant_req_vocations', emoji: '🕯️' },
  { id: 'sick', intentionKey: 'constant_req_sick', emoji: '❤️' },
] as const

function validateIntention(text: string): string | null {
  const trimmed = text.trim()
  if (trimmed.length < 4) return 'Please share a brief prayer intention (at least 4 characters).'
  if (trimmed.length > 500) return 'Please keep your prayer request under 500 characters.'
  if (BLOCKED_PATTERNS.some((re) => re.test(trimmed))) {
    return 'Please keep the Prayer Requests wall sacred, respectful, and free of links.'
  }
  return null
}

export default function NeedsClient({
  initialNeeds,
  initialMyNeeds,
}: {
  initialNeeds: Need[]
  initialMyNeeds: Need[]
}) {
  const { userId } = useUserProfile()
  const { toast, confirmDialog } = useToast()
  const [activeTab, setActiveTab] = useState<'community' | 'mine'>('community')
  const [needs, setNeeds] = useState<Need[]>(initialNeeds)
  const [myNeeds, setMyNeeds] = useState<Need[]>(initialMyNeeds)
  const [hasMore, setHasMore] = useState(initialNeeds.length === PAGE_SIZE)
  const [newNeed, setNewNeed] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const { language, t } = useLanguage()
  const trackingClass = language === 'ml' ? '' : 'tracking-widest'

  async function handleLoadMore() {
    setLoadingMore(true)
    const supabase = createClient()
    const from = needs.length
    const to = from + PAGE_SIZE - 1
    const { data, error: fetchErr } = await supabase
      .from('needs')
      .select('id, user_id, intention, status, created_at')
      .eq('status', 'pending')
      .or('reports_count.is.null,reports_count.lt.3')
      .order('created_at', { ascending: false })
      .range(from, to)

    setLoadingMore(false)
    if (fetchErr) {
      toast(fetchErr.message, 'error')
      return
    }
    const nextRows = (data as Need[]) ?? []
    setNeeds((prev) => [...prev, ...nextRows])
    setHasMore(nextRows.length === PAGE_SIZE)
  }

  async function handlePost(e: React.FormEvent) {
    e.preventDefault()
    if (!newNeed.trim()) return
    setError('')

    const validationErr = validateIntention(newNeed)
    if (validationErr) {
      setError(validationErr)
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
    }
    setNeeds((prev) => [optimisticNeed, ...prev])
    setMyNeeds((prev) => [optimisticNeed, ...prev])
    setNewNeed('')

    const { data: inserted, error: postError } = await supabase
      .from('needs')
      .insert({ user_id: userId, intention: intentionText })
      .select('id, user_id, intention, status, created_at')
      .single()

    setPosting(false)
    if (!postError && inserted) {
      const real = inserted as Need
      setNeeds((prev) => prev.map((n) => (n.id === tempId ? real : n)))
      setMyNeeds((prev) => prev.map((n) => (n.id === tempId ? real : n)))
      toast(
        language === 'en'
          ? 'Your prayer request has been posted to the sanctuary wall.'
          : 'നിങ്ങളുടെ പ്രാർത്ഥനാ അഭ്യർത്ഥന പോസ്റ്റ് ചെയ്തു.',
        'success'
      )
    } else {
      const msg = postError?.message || 'Failed to post request'
      setError(msg)
      toast(msg, 'error')
      setNeeds((prev) => prev.filter((n) => n.id !== tempId))
      setMyNeeds((prev) => prev.filter((n) => n.id !== tempId))
      setNewNeed(intentionText)
    }
  }

  function handleCommit(need: Need) {
    // Keep status as 'pending' until the user actually submits the prayer on /dashboard/deposit
    router.push(`/dashboard/deposit?needId=${need.id}&intention=${encodeURIComponent(need.intention)}`)
  }

  async function handleReport(id: string) {
    const confirmed = await confirmDialog({
      title: language === 'en' ? 'Report Prayer Request?' : 'റിപ്പോർട്ട് ചെയ്യണോ?',
      message:
        language === 'en'
          ? 'Report this prayer request for inappropriate or spam content? It will be hidden from your view immediately.'
          : 'ഈ പ്രാർത്ഥനാ അഭ്യർത്ഥന അനുചിതമാണെന്ന് റിപ്പോർട്ട് ചെയ്യണോ?',
      confirmLabel: language === 'en' ? 'Report' : 'റിപ്പോർട്ട്',
      danger: true,
    })
    if (!confirmed) return

    setNeeds((prev) => prev.filter((n) => n.id !== id))

    await fetch('/api/report_need', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ needId: id }),
    })
    toast('Thank you. The request has been reported and hidden from your view.', 'info')
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="font-serif text-3xl font-semibold text-ink dark:text-white">{t.needs}</h1>
        <p className="font-serif italic text-gray-500 dark:text-gray-400 mt-1">{t.post_burden}</p>
      </div>

      <form
        onSubmit={handlePost}
        className="mb-10 bg-white/50 dark:bg-white/5 p-6 rounded-2xl border border-gold/10 shadow-lg"
      >
        <label className={`text-xs font-bold uppercase ${trackingClass} text-gold block mb-3 text-center`}>
          {t.request_prayer}
        </label>
        <textarea
          value={newNeed}
          onChange={(e) => setNewNeed(e.target.value)}
          maxLength={500}
          placeholder={
            language === 'en'
              ? 'Share a prayer intention for yourself or a loved one...'
              : 'നിങ്ങളുടെ പ്രാർത്ഥനാ നിയോഗം ഇവിടെ എഴുതുക...'
          }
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
          <p className={`text-center text-red-400 text-[11px] mt-2 font-semibold`}>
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

      {/* Tabs: Active Requests vs My Requests */}
      <div className="flex gap-1 bg-gray-100 dark:bg-white/5 p-1 rounded-xl mb-6 border border-gray-200/50 dark:border-white/5">
        <button
          type="button"
          onClick={() => setActiveTab('community')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
            activeTab === 'community'
              ? 'bg-white dark:bg-white/10 text-gold shadow-sm'
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
          }`}
        >
          {t.pending_needs} ({needs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mine')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
            activeTab === 'mine'
              ? 'bg-white dark:bg-white/10 text-gold shadow-sm'
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
          }`}
        >
          {language === 'en' ? 'My Requests' : 'എന്റെ അഭ്യർത്ഥനകൾ'} ({myNeeds.length})
        </button>
      </div>

      <div className="space-y-4">
        {activeTab === 'community' ? (
          <>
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
                      {need.user_id !== userId && (
                        <button
                          onClick={() => handleReport(need.id)}
                          className="text-gray-400 hover:text-red-400 px-3 py-1.5 rounded-lg text-xs transition-colors"
                          title="Report inappropriate content"
                        >
                          ⚑
                        </button>
                      )}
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
          </>
        ) : myNeeds.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-2xl">
            <p className="text-gray-400 italic font-serif">
              {language === 'en'
                ? 'You have not posted any prayer requests yet.'
                : 'നിങ്ങൾ ഇതുവരെ പ്രാർത്ഥനാ അഭ്യർത്ഥനകൾ ഒന്നും പോസ്റ്റ് ചെയ്തിട്ടില്ല.'}
            </p>
          </div>
        ) : (
          myNeeds.map((need) => (
            <div
              key={need.id}
              className="card-gold rounded-2xl p-5 shadow-md flex flex-col gap-3"
              style={{ contentVisibility: 'auto', containIntrinsicSize: '100px' }}
            >
              <div className="flex justify-between items-start gap-3">
                <p className="font-serif italic text-lg text-ink dark:text-gray-200 leading-snug text-balance">
                  &ldquo;{need.intention}&rdquo;
                </p>
                <span
                  className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                    need.status === 'fulfilled'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-gold/15 text-gold-dark dark:text-gold-light'
                  }`}
                >
                  {need.status === 'fulfilled'
                    ? language === 'en'
                      ? '✓ Prayed For'
                      : '✓ പ്രാർത്ഥിച്ചു'
                    : language === 'en'
                      ? 'Pending'
                      : 'കാത്തിരിക്കുന്നു'}
                </span>
              </div>
              <span className="text-[10px] text-gray-400">
                {new Date(need.created_at).toLocaleDateString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
