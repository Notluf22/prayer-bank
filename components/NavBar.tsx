'use client'
import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/LanguageContext'
import { useUserProfile } from '@/lib/UserProfileContext'
import ThemeToggle from './ThemeToggle'

export default function NavBar() {
  const router = useRouter()
  const pathname = usePathname()
  const { profile } = useUserProfile()
  const { language, setLanguage, t } = useLanguage()
  const [moreOpen, setMoreOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement | null>(null)

  // Close menus on route change
  useEffect(() => {
    setMoreOpen(false)
    setMobileMenuOpen(false)
  }, [pathname])

  // Close desktop "More" dropdown when clicking outside
  useEffect(() => {
    if (!moreOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [moreOpen])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  // Clear, concise labels so every link is immediately understandable
  const primaryLinks = [
    { href: '/dashboard', icon: '🏠', label: t.home },
    { href: '/dashboard/needs', icon: '🕯️', label: language === 'en' ? 'Needs' : t.needs },
    { href: '/dashboard/deposit', icon: '🤲', label: language === 'en' ? 'Deposit' : t.share },
    { href: '/dashboard/withdraw', icon: '📿', label: language === 'en' ? 'Receive' : t.receive },
    { href: '/dashboard/adoration', icon: '🛐', label: language === 'en' ? 'Adoration' : t.adoration_chapel },
  ]

  const secondaryLinks = [
    { href: '/dashboard/gift', icon: '🎁', label: t.gift, desc: language === 'en' ? 'Send a prayer or credits card' : t.gift_desc },
    { href: '/dashboard/redeem', icon: '✨', label: t.redeem, desc: language === 'en' ? 'Enter a blessing code' : t.claim_desc },
    { href: '/dashboard/vault', icon: '🏛️', label: t.vault, desc: language === 'en' ? 'Prayers shared & received' : t.history_desc },
    { href: '/dashboard/settings', icon: '⚙️', label: t.settings, desc: language === 'en' ? 'Display name & privacy' : t.identity_treasury },
  ]

  const isSecondaryActive = secondaryLinks.some((l) => pathname === l.href)

  return (
    <>
      <nav className="border-b border-gold/15 bg-white/85 dark:bg-ink/85 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          {/* Brand */}
          <Link href="/dashboard" className="group flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center border border-gold/25 group-hover:bg-gold/20 transition-colors">
              <span className="text-sm leading-none">🕊</span>
            </div>
            <span className="font-serif text-lg font-bold tracking-tight text-ink dark:text-white">
              PrayerBank
            </span>
          </Link>

          {/* Desktop Navigation — clean, always-labeled primary links + More menu */}
          <div className="hidden md:flex items-center gap-1">
            {primaryLinks.map((l) => {
              const isActive = pathname === l.href
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-gold/15 text-gold-dark dark:text-gold-light font-semibold'
                      : 'text-gray-600 dark:text-gray-300 hover:text-ink dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="text-sm leading-none">{l.icon}</span>
                  <span>{l.label}</span>
                </Link>
              )
            })}

            {/* More Dropdown */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                  isSecondaryActive || moreOpen
                    ? 'bg-gold/15 text-gold-dark dark:text-gold-light font-semibold'
                    : 'text-gray-600 dark:text-gray-300 hover:text-ink dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/5'
                }`}
              >
                <span>{language === 'en' ? 'More' : 'കൂടുതൽ'}</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {moreOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#22192d] border border-gold/20 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {secondaryLinks.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                          isActive
                            ? 'bg-gold/15 text-gold-dark dark:text-gold-light'
                            : 'hover:bg-gray-100 dark:hover:bg-white/5 text-ink dark:text-gray-100'
                        }`}
                      >
                        <span className="text-lg leading-none mt-0.5">{item.icon}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-tight">{item.label}</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </Link>
                    )
                  })}

                  <div className="my-1.5 h-px bg-gray-200/70 dark:bg-white/10" />

                  <button
                    type="button"
                    onClick={signOut}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>{t.sign_out}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: Grace balance + Language + Theme */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/dashboard/vault"
              title={t.available_grace}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gold/10 border border-gold/20 text-xs font-bold text-gold-dark dark:text-gold-light hover:bg-gold/15 transition-colors"
            >
              <span>✨</span>
              <span>{Number((profile?.credits ?? 0).toFixed(1))}</span>
            </Link>

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ml' : 'en')}
              className="px-2.5 py-1.5 rounded-xl bg-gray-100/80 dark:bg-white/5 text-xs font-semibold text-ink dark:text-gold-light border border-gray-200/70 dark:border-gold/15 hover:border-gold/40 transition-colors"
              title="Switch Language / ഭാഷ മാറ്റുക"
            >
              {language === 'en' ? 'മലയാളം' : 'EN'}
            </button>

            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation Bar — spacious, clear icon + text labels */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-gold/15 bg-white/95 dark:bg-[#1a1421]/95 backdrop-blur-md">
        <div className="grid grid-cols-5 h-16 px-1">
          {primaryLinks.slice(0, 4).map((l) => {
            const isActive = pathname === l.href
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  isActive
                    ? 'text-gold-dark dark:text-gold-light font-semibold'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <span className="text-lg leading-none">{l.icon}</span>
                <span className="text-[10px] leading-tight truncate max-w-[64px]">{l.label}</span>
              </Link>
            )
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              mobileMenuOpen || pathname === '/dashboard/adoration' || isSecondaryActive
                ? 'text-gold-dark dark:text-gold-light font-semibold'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            <span className="text-lg leading-none">{mobileMenuOpen ? '✕' : '☰'}</span>
            <span className="text-[10px] leading-tight">{language === 'en' ? 'More' : 'കൂടുതൽ'}</span>
          </button>
        </div>
      </div>

      {/* Mobile "More" Drawer Sheet */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute bottom-16 inset-x-0 rounded-t-3xl bg-parchment dark:bg-[#21182b] border-t border-gold/25 p-5 shadow-2xl space-y-2 animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20 mx-auto mb-3" />

            <Link
              href="/dashboard/adoration"
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors ${
                pathname === '/dashboard/adoration'
                  ? 'bg-gold/15 text-gold-dark dark:text-gold-light'
                  : 'bg-white/70 dark:bg-white/5 text-ink dark:text-white'
              }`}
            >
              <span className="text-xl">🛐</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{t.adoration_chapel}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t.adore_hours_desc}</p>
              </div>
              <span className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full uppercase">
                Live
              </span>
            </Link>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {secondaryLinks.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl transition-colors ${
                      isActive
                        ? 'bg-gold/15 text-gold-dark dark:text-gold-light border border-gold/30'
                        : 'bg-white/70 dark:bg-white/5 text-ink dark:text-white border border-transparent'
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-xs font-semibold truncate">{item.label}</span>
                  </Link>
                )
              })}
            </div>

            <button
              type="button"
              onClick={signOut}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50/80 dark:bg-red-950/30 border border-red-200/50 dark:border-red-500/20"
            >
              <span>{t.sign_out}</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
