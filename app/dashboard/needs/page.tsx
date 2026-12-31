import { createClient, getServerUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NeedsClient, { Need } from './NeedsClient'

export default async function NeedsPage() {
  const user = await getServerUser()
  if (!user) redirect('/auth')

  const supabase = createClient()
  const [activeRes, myRes] = await Promise.all([
    supabase
      .from('needs')
      .select('id, user_id, intention, status, created_at')
      .eq('status', 'pending')
      .or('reports_count.is.null,reports_count.lt.3')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('needs')
      .select('id, user_id, intention, status, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  return (
    <NeedsClient
      initialNeeds={(activeRes.data as Need[]) ?? []}
      initialMyNeeds={(myRes.data as Need[]) ?? []}
    />
  )
}
