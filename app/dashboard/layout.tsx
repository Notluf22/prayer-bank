import { getServerUser, getServerProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NavBar from '@/components/NavBar'
import { UserProfileProvider } from '@/lib/UserProfileContext'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser()
  if (!user) redirect('/auth')

  const profile = await getServerProfile()

  return (
    <UserProfileProvider userId={user.id} initialProfile={profile}>
      <div className="min-h-screen bg-parchment dark:bg-parchment-dark transition-colors duration-300">
        <NavBar />
        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-10">{children}</main>
      </div>
    </UserProfileProvider>
  )
}
