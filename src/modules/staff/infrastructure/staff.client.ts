import { getSupabase } from '../../../shared/supabase'

export async function staffRequest(method: 'GET' | 'POST' | 'DELETE', email?: string, role?: string) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase no está configurado.')
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.access_token) throw new Error('La sesión ha expirado. Inicia sesión de nuevo.')
  const url = method === 'DELETE' ? `/api/staff?email=${encodeURIComponent(email ?? '')}` : '/api/staff'
  const response = await fetch(url, {
    method, cache: 'no-store',
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(method === 'POST' ? { body: JSON.stringify({ email, role }) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error ?? 'No se pudo completar la operación.')
  return result
}
