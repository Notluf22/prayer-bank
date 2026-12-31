import { createClient, getServerUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Prayer } from '@/lib/types'
import VaultClient from './VaultClient'

export default async function VaultPage() {
  const user = await getServerUser()
  if (!user) redirect('/auth')

  const supabase = createClient()
  const [givenRes, receivedRes] = await Promise.all([
    supabase
      .from('prayers')
      .select('id, type, intention, status, created_at, offered_for, credit_value, depositor_id, withdrawn_by, gifted_via, country')
      .eq('depositor_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('prayers')
      .select('id, type, intention, status, created_at, offered_for, credit_value, depositor_id, withdrawn_by, gifted_via, country, depositor:profiles!depositor_id(display_name, country)')
      .eq('withdrawn_by', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  return (
    <VaultClient
      initialGiven={(givenRes.data as Prayer[]) ?? []}
      initialReceived={(receivedRes.data as unknown as Prayer[]) ?? []}
    />
  )
}
