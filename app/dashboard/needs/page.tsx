import { createClient } from '@/lib/supabase/server'
import NeedsClient, { Need } from './NeedsClient'

export default async function NeedsPage() {
  const supabase = createClient()
  const { data } = await supabase
    .from('needs')
    .select('id, user_id, intention, status, created_at, user:profiles!user_id(display_name)')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(20)

  return <NeedsClient initialNeeds={(data as unknown as Need[]) ?? []} />
}
