'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Prayer, PRAYER_TYPES } from '@/lib/types'
import { useLanguage } from '@/lib/LanguageContext'
import { translations } from '@/lib/translations'
import { useUserProfile } from '@/lib/UserProfileContext'

const PAGE_SIZE = 20

const PRAYER_META: Record<string, { emoji: string; name: string }> = Object.fromEntries(
  PRAYER_TYPES.map((p) => [p.id, { emoji: p.emoji, name: p.name }])
)

export default function VaultClient({
  initialGiven,
  initialReceived,
}: {
  initialGiven: Prayer[]
  initialReceived: Prayer[]
}) {
  const { userId } = useUserProfile()
  const { language } = useLanguage()
  const t = translations[language]
  const [activeTab, setActiveTab] = useState<'given' | 'received'>('given')
  const [givenPrayers, setGivenPrayers] = useState<Prayer[]>(initialGiven)
  const [receivedPrayers, setReceivedPrayers] = useState<Prayer[]>(initialReceived)
  const [hasMoreGiven, setHasMoreGiven] = useState(initialGiven.length === PAGE_SIZE)
  const [hasMoreReceived, setHasMoreReceived] = useState(initialReceived.length === PAGE_SIZE)
  const [loadingMore, setLoadingMore] = useState(false)

  const trackingClass = language === 'ml' ? '' : 'tracking-widest'

  async function handleLoadMore() {
    setLoadingMore(true)
    const supabase = createClient()

    if (activeTab === 'given') {
      const from = givenPrayers.length
      const { data } = await supabase
        .from('prayers')
        .select('id, type, intention, status, created_at, offered_for, credit_value, depositor_id, withdrawn_by, gifted_via, country')
        .eq('depositor_id', userId)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1)
      const rows = (data as Prayer[]) ?? []
      setGivenPrayers((prev) => [...prev, ...rows])
      setHasMoreGiven(rows.length === PAGE_SIZE)
    } else {
      const from = receivedPrayers.length
      const { data } = await supabase
        .from('prayers')
        .select('id, type, intention, status, created_at, offered_for, credit_value, depositor_id, withdrawn_by, gifted_via, country, depositor:profiles!depositor_id(display_name, country)')
        .eq('withdrawn_by', userId)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1)
      const rows = (data as unknown as Prayer[]) ?? []
      setReceivedPrayers((prev) => [...prev, ...rows])
      setHasMoreReceived(rows.length === PAGE_SIZE)
    }

    setLoadingMore(false)
  }

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="font-serif text-3xl font-semibold text-ink dark:text-white">{t.history}</h1>
        <p className="font-serif italic text-gray-500 dark:text-gray-400 mt-1">{t.history_desc}</p>
      </div>

      <div className="flex gap-1 bg-gray-100 dark:bg-white/5 p-1 rounded-xl mb-6 border border-gray-200/50 dark:border-white/5">
        <button
          onClick={() => setActiveTab('given')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all active:scale-95 ${
            activeTab === 'given'
              ? 'bg-white dark:bg-white/10 text-gold shadow-sm'
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
          }`}
        >
          {t.shared} ({givenPrayers.length})
        </button>
        <button
          onClick={() => setActiveTab('received')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all active:scale-95 ${
            activeTab === 'received'
              ? 'bg-white dark:bg-white/10 text-gold shadow-sm'
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
          }`}
        >
          {t.received} ({receivedPrayers.length})
        </button>
      </div>

      <div className="space-y-4">
        {activeTab === 'given' ? (
          givenPrayers.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-3xl flex flex-col items-center justify-center space-y-4">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gold/50">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              <p className="text-gray-400 italic font-serif text-lg">{t.no_history}</p>
              <Link
                href="/dashboard/deposit"
                className="mt-4 px-6 py-2 rounded-xl border border-gold/30 text-gold text-sm font-bold uppercase tracking-widest hover:bg-gold/10 transition-colors"
              >
                Make a Deposit
              </Link>
            </div>
          ) : (
            givenPrayers.map((p) => {
              const meta = PRAYER_META[p.type] ?? { emoji: '🙏', name: p.type }
              return (
                <div
                  key={p.id}
                  className="card-gold rounded-xl p-4 flex gap-3 hover:shadow-lg transition-all active:scale-[0.99] hover:scale-[1.01] group"
                  style={{ contentVisibility: 'auto', containIntrinsicSize: '96px' }}
                >
                  <span className="text-2xl">{meta.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <p className={`text-xs font-bold uppercase ${trackingClass} text-gold`}>{meta.name}</p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          p.status === 'available' ? 'bg-green-100 text-green-600' : 'bg-gold/10 text-gold'
                        }`}
                      >
                        {p.status === 'available' ? t.available : t.received}
                      </span>
                    </div>
                    {p.intention && p.intention !== 'For the recipient of this grace' && (
                      <p className="font-serif italic text-sm text-ink dark:text-gray-200 mt-1">
                        &ldquo;{p.intention}&rdquo;
                      </p>
                    )}
                    <p className="text-[10px] text-gray-400 mt-2">
                      {t.shared_on} {new Date(p.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )
            })
          )
        ) : receivedPrayers.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-2xl">
            <p className="text-gray-400 italic">{t.no_history}</p>
          </div>
        ) : (
          receivedPrayers.map((p) => {
            const meta = PRAYER_META[p.type] ?? { emoji: '🙏', name: p.type }
            return (
              <div
                key={p.id}
                className="card-gold rounded-xl p-4 flex gap-3 hover:shadow-lg transition-all active:scale-[0.99] hover:scale-[1.01] group"
                style={{ contentVisibility: 'auto', containIntrinsicSize: '96px' }}
              >
                <span className="text-2xl">{meta.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-bold uppercase ${trackingClass} text-gold`}>{meta.name}</p>
                  {p.intention && p.intention !== 'For the recipient of this grace' && (
                    <p className="font-serif italic text-sm text-ink dark:text-gray-200 mt-1 text-balance">
                      &ldquo;{p.intention}&rdquo;
                    </p>
                  )}
                  <div className="flex justify-between items-end mt-2">
                    <p className="text-[10px] text-gray-400">
                      {p.depositor?.country && `${t.from}: ${p.depositor.country} · `}
                      {t.received_on} {new Date(p.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            )
          })
        )}

        {((activeTab === 'given' && hasMoreGiven) || (activeTab === 'received' && hasMoreReceived)) && (
          <div className="text-center mt-6">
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
