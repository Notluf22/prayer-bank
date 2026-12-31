'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PRAYER_TYPES } from '@/lib/types'
import { useLanguage } from '@/lib/LanguageContext'
import { useUserProfile } from '@/lib/UserProfileContext'
import { useToast } from '@/components/ToastProvider'

export default function DepositPage() {
  const router = useRouter()
  const { language, t } = useLanguage()
  const { toast } = useToast()
  const { adjustCredits } = useUserProfile()
  const [selectedType, setSelectedType] = useState(PRAYER_TYPES[0])
  const [multiplier, setMultiplier] = useState<number>(1)
  const [customMultiplier, setCustomMultiplier] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const searchParams = useSearchParams()
  const needId = searchParams.get('needId')
  const specificIntention = searchParams.get('intention')

  // Reset multiplier when changing prayer type
  useEffect(() => {
    setMultiplier(1)
    setCustomMultiplier('')
  }, [selectedType])

  const totalCredits = Number((selectedType.creditValue * multiplier).toFixed(1))

  async function handleDeposit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    
    fetch('/api/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        type: selectedType.id, 
        multiplier,
        intention: specificIntention || 'For the recipient of this grace', 
        offeredFor: 'The Global Treasury',
        needId: needId
      }),
    }).then(async (res) => {
      setLoading(false)
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast(err.error || 'Something went wrong. Please try again.', 'error')
        return
      }
      const data = await res.json().catch(() => ({}))
      const appliedCredits = typeof data.creditValue === 'number' ? data.creditValue : totalCredits
      adjustCredits(needId ? -appliedCredits : appliedCredits)
      setDone(true)
      router.refresh()
    }).catch(() => {
      setLoading(false)
      toast('Something went wrong. Please try again.', 'error')
    })
  }

  const trackingClass = language === 'ml' ? '' : 'tracking-widest'

  if (done) return (
    <div className="text-center py-10 animate-in fade-in zoom-in duration-500">
      <p className="text-5xl mb-4">🤲</p>
      <h2 className="font-serif text-3xl font-semibold text-ink dark:text-white mb-2">{t.prayer_shared}</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-6">
        {needId 
          ? <>You offered <strong>{totalCredits} {t.credits}</strong> from your balance for this intention.</>
          : <>{t.shared_grace_earned} <strong>+{totalCredits} {t.credits}</strong></>}
      </p>
      
      <div className="p-6 bg-white/50 dark:bg-white/5 rounded-2xl border border-gold/20 shadow-lg mb-8 relative overflow-hidden mx-auto max-w-md">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-50"></div>
        <p className="text-3xl mb-3">{selectedType.emoji}</p>
        <p className={`text-xs font-bold uppercase ${trackingClass} text-gold mb-3`}>
          {multiplier > 1 ? `${multiplier}x ` : ''}{selectedType.name}
        </p>
        <p className="font-serif text-xl text-ink dark:text-white leading-relaxed italic text-balance">
          &ldquo;{t.prayer_texts?.[selectedType.id as keyof typeof t.prayer_texts] || selectedType.description}&rdquo;
        </p>
      </div>

      <p className="font-serif italic text-gray-400 mb-8 max-w-sm mx-auto">{t.shared_treasury_desc}</p>
      <div className="flex gap-3 justify-center">
        <button onClick={() => setDone(false)} className="btn-gold px-6 py-2 rounded-xl font-serif active:scale-95 transition-transform hover:scale-105 hover:shadow-lg">{t.share_another}</button>
        <button onClick={() => router.push('/dashboard')} className="border border-gray-200 dark:border-white/10 px-6 py-2 rounded-xl text-sm active:scale-95 transition-transform hover:bg-gray-50 dark:hover:bg-white/5">{t.back_to_dashboard}</button>
      </div>
    </div>
  )

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="font-serif text-3xl font-semibold text-ink dark:text-white">{t.share_prayer}</h1>
        <p className="font-serif italic text-gray-500 dark:text-gray-400 mt-1">{t.share_grace_desc}</p>
      </div>

      <form onSubmit={handleDeposit} className="space-y-6">
        {specificIntention && (
          <div className="bg-ink dark:bg-white/5 border border-gold/30 rounded-2xl p-5 mb-4 shadow-xl animate-in fade-in zoom-in">
            <p className={`text-[10px] font-bold uppercase ${trackingClass} text-gold mb-2 text-center`}>{t.special_intention}</p>
            <p className="font-serif italic text-white dark:text-gray-200 text-center text-lg leading-relaxed">
              &ldquo;{specificIntention}&rdquo;
            </p>
          </div>
        )}
        {/* Prayer type grid */}
        <div>
          <label className={`text-xs font-bold uppercase ${trackingClass} text-gray-400 block mb-3`}>{t.prayer_type_completed}</label>
          <div className="grid grid-cols-2 gap-2">
            {PRAYER_TYPES.map(pt => (
              <button
                key={pt.id}
                type="button"
                onClick={() => setSelectedType(pt)}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all active:scale-95 hover:scale-[1.02] hover:shadow-md group ${
                  selectedType.id === pt.id
                    ? 'border-gold bg-amber-50 dark:bg-gold/10 text-ink dark:text-white shadow-md'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:border-gold/50 dark:hover:border-gold/50'
                }`}
              >
                <span className="text-xl group-hover:scale-110 transition-transform">{pt.emoji}</span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{pt.name}</p>
                  <p className="text-xs text-gray-400">+{pt.creditValue} {t.credits}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Multiplier for Prayers */}
        {['hail_mary', 'our_father', 'divine_mercy', 'holy_rosary'].includes(selectedType.id) && (
          <div className="animate-in fade-in slide-in-from-top-2">
            <label className={`text-xs font-bold uppercase ${trackingClass} text-gray-400 block mb-3`}>How Many Prayers?</label>
            <div className="flex flex-wrap gap-2">
              {[1, 10, 50].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setMultiplier(num)
                    setCustomMultiplier('')
                  }}
                  className={`px-4 py-2 rounded-xl border transition-all text-sm font-medium ${
                    multiplier === num && !customMultiplier
                      ? 'border-gold bg-amber-50 dark:bg-gold/10 text-ink dark:text-white'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:border-gold/50 dark:hover:border-gold/50'
                  }`}
                >
                  {num}x
                </button>
              ))}
              <input
                type="number"
                min="1"
                placeholder="Custom..."
                value={customMultiplier}
                onChange={(e) => {
                  setCustomMultiplier(e.target.value)
                  const val = parseInt(e.target.value)
                  if (!isNaN(val) && val > 0) {
                    setMultiplier(val)
                  }
                }}
                className={`w-28 px-4 py-2 rounded-xl border transition-all text-sm bg-white dark:bg-white/5 focus:outline-none focus:ring-1 focus:ring-gold ${
                  customMultiplier ? 'border-gold text-ink dark:text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              />
            </div>
          </div>
        )}

        {/* Info box & Prayer Text */}
        <div className="p-5 bg-amber-50 dark:bg-gold/10 rounded-xl border border-gold/20 space-y-3">
          <p className="font-serif text-lg text-ink dark:text-white leading-relaxed text-center italic">
            &ldquo;{t.prayer_texts?.[selectedType.id as keyof typeof t.prayer_texts] || selectedType.description}&rdquo;
          </p>
          <div className="w-12 h-px bg-gold/30 mx-auto"></div>
          <p className="text-xs text-center text-gray-600 dark:text-gray-400 italic">
            {t.share_merit_desc}
          </p>
        </div>

        {/* Credit preview */}
        <div className="flex justify-between items-center bg-white/50 dark:bg-white/5 rounded-xl px-4 py-3 border border-gray-100 dark:border-white/5">
          <span className="text-sm text-gray-500">{needId ? 'Grace required' : t.credits_earn}</span>
          <span className={`font-serif text-lg font-semibold ${needId ? 'text-red-400' : 'text-gold'}`}>
            {needId ? '-' : '+'}{totalCredits} {t.credits}
          </span>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-gold w-full font-serif text-lg py-4 rounded-xl disabled:opacity-50 shadow-lg active:scale-[0.98] transition-transform hover:scale-[1.01] hover:shadow-xl"
        >
          {loading ? t.sharing_grace : t.share_grace_btn}
        </button>
      </form>
    </div>
  )
}

