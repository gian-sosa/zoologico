import { createClient } from '@supabase/supabase-js'

// Deliberadamente por petición: no conservar secretos ni sesiones entre entornos.
export function serverClient(authorization) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(authorization ? { global: { headers: { Authorization: authorization } } } : {}),
  })
}
