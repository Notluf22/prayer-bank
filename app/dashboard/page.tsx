import { createClient, getServerUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

export default async function DashboardPage() {
  const user = await getServerUser()
  if (!user) redirect('/auth')

  const supabase = createClient()
  const [countRes, sparksRes] = await Promise.all([
    supabase.from('prayers').select('id', { count: 'exact', head: true }),
    supabase
      .from('prayers')
      .select('id, intention, type, offered_for')
      .eq('depositor_id', user.id)
      .not('withdrawn_by', 'is', null)
      .limit(50),
  ])

  return (
    <DashboardClient
      initialGlobalCount={countRes.count ?? 0}
      initialSparkPrayers={sparksRes.data ?? []}
    />
  )
}
