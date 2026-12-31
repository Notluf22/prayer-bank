import type { Metadata } from 'next'
import '../styles/globals.css'
import { LanguageProvider } from '@/lib/LanguageContext'
import { ToastProvider } from '@/components/ToastProvider'
import { Cormorant_Garamond, Lato } from 'next/font/google'

const cormorant = Cormorant_Garamond({ 
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
})

const lato = Lato({ 
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-lato',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://prayerbank.vercel.app'),
  title: 'Prayer Bank — A Treasury of Faith',
  description: 'Deposit prayers and share them with people all over the world. Withdraw prayers gifted by the global community.',
  keywords: ['Prayer Bank', 'global prayer network', 'share grace', 'catholic prayer chain', 'perpetual adoration', 'online prayer requests'],
  openGraph: {
    title: 'Prayer Bank — A Treasury of Faith',
    description: 'Deposit prayers and share them with people all over the world. Withdraw prayers gifted by the global community.',
    url: 'https://prayerbank.vercel.app',
    siteName: 'Prayer Bank',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prayer Bank — A Treasury of Faith',
    description: 'Deposit prayers and share them with people all over the world. Withdraw prayers gifted by the global community.',
  },
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  return (
    <html lang="en" className={`${cormorant.variable} ${lato.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {supabaseUrl ? <link rel="preconnect" href={supabaseUrl} crossOrigin="anonymous" /> : null}
      </head>
      <body className="min-h-screen bg-parchment dark:bg-parchment-dark text-ink dark:text-ink-dark transition-colors duration-300 font-sans">
        <LanguageProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
