import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabase, isAdminEmail, isSupabaseConfigured } from '../../shared/supabase'
import { isStaff } from './roles'
import type { Role } from './roles'
import { signOutCurrentSession } from './sign-out'
import { clearPostLoginNext, safePostLoginPath, savePostLoginNext } from './redirect'
export { consumePostLoginNext } from './redirect'

interface AuthState {
  role: Role
  user: User | null
  username: string | null
  loading: boolean
  configured: boolean
  unauthorizedEmail: string | null
  loggingOut: boolean
  logoutError: string | null
  logoutSucceeded: boolean
  signInWithGoogle: (next?: string) => Promise<string | null>
  logout: () => Promise<boolean>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<Role>('visitante')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [logoutSucceeded, setLogoutSucceeded] = useState(false)
  const authRevision = useRef(0)
  const logoutInFlight = useRef<Promise<boolean> | null>(null)
  const invalidateAuth = useCallback(() => { authRevision.current++ }, [])

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return
    const client = supabase
    let mounted = true

    async function synchronizeUser(sessionUser: User | null, token: string | null = null) {
      if (!mounted || logoutInFlight.current) return
      const currentRevision = ++authRevision.current
      if (sessionUser && !sessionUser.is_anonymous && !isAdminEmail(sessionUser.email)) {
        if (!mounted) return
        setUnauthorizedEmail(sessionUser.email ?? 'desconocido')
        void client.auth.signOut({ scope: 'local' }).catch(() => { /* El acceso ya se ha denegado. */ })
        setUser(null)
        setRole('visitante')
        setLoading(false)
        return
      }
      if (!sessionUser || sessionUser.is_anonymous) {
        if (!mounted) return
        setUser(null)
        setRole('visitante')
        setUnauthorizedEmail(null)
        setLoading(false)
        return
      }
      // Una invitación solo se activa tras iniciar sesión con Google;
      // el servidor revalida identidad y consulta rol actual en cada acceso.
      try {
        const response = token ? await fetch('/api/staff-access', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }) : null
        const data: { role?: Role } | null = response?.ok ? await response.json() : null
        if (!mounted || currentRevision !== authRevision.current) return
        const nextRole: Role = data?.role && isStaff(data.role) ? data.role : 'visitante'
        setUser(isStaff(nextRole) ? sessionUser : null)
        setRole(nextRole)
        setUnauthorizedEmail(isStaff(nextRole) ? null : sessionUser.email ?? 'desconocido')
      } catch {
        if (!mounted || currentRevision !== authRevision.current) return
        setUser(null)
        setRole('visitante')
        setUnauthorizedEmail(sessionUser.email ?? 'desconocido')
      }
      if (mounted && currentRevision === authRevision.current) setLoading(false)
    }

    const initialRevision = authRevision.current
    void supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && initialRevision === authRevision.current) void synchronizeUser(error ? null : data.session?.user ?? null, data.session?.access_token ?? null)
    }).catch(() => { if (mounted && initialRevision === authRevision.current) void synchronizeUser(null) })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') {
        invalidateAuth()
        setUser(null)
        setRole('visitante')
        setLoading(false)
        return
      }
      if (logoutInFlight.current) return
      // No ejecutar consultas Supabase dentro del bloqueo del callback Auth.
      const eventRevision = ++authRevision.current
      window.setTimeout(() => {
        if (mounted && eventRevision === authRevision.current) void synchronizeUser(session?.user ?? null, session?.access_token ?? null)
      }, 0)
    })

    // Actualizar permisos cuando el usuario regresa a la pestaña; las API
    // verifican el rol en el servidor incluso con sesiones anteriores.
    const refreshOnFocus = () => {
      void client.auth.getSession().then(({data,error}) => {
        if (mounted && !logoutInFlight.current)
          void synchronizeUser(error ? null : data.session?.user ?? null, data.session?.access_token ?? null)
      }).catch(() => { if (mounted) void synchronizeUser(null) })
    }
    window.addEventListener('focus', refreshOnFocus)

    return () => {
      mounted = false
      invalidateAuth()
      listener.subscription.unsubscribe()
      window.removeEventListener('focus', refreshOnFocus)
    }
  }, [invalidateAuth])

  const signInWithGoogle = useCallback(async (next?: string): Promise<string | null> => {
    const supabase = getSupabase()
    if (!supabase) return 'Falta configurar Supabase (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).'
    setUnauthorizedEmail(null)
    setLogoutError(null)
    setLogoutSucceeded(false)
    // El state de React Router se pierde al salir a Google, así que el destino
    // viaja dentro del propio redirectTo para volver directo al panel.
    // OJO: esta URL debe estar en la allowlist "Redirect URLs" de Supabase.
    const destination = safePostLoginPath(next)
    savePostLoginNext(destination)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${destination}`,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (error) clearPostLoginNext()
      return error ? 'No se pudo iniciar sesión con Google. Comprueba tu conexión e inténtalo de nuevo.' : null
    } catch {
      clearPostLoginNext()
      return 'No se pudo conectar con Google. Comprueba tu conexión e inténtalo de nuevo.'
    }
  }, [])

  const logout = useCallback((): Promise<boolean> => {
    if (logoutInFlight.current) return logoutInFlight.current
    invalidateAuth()
    setLoggingOut(true)
    setLogoutError(null)
    setLogoutSucceeded(false)
    // Diferir el inicio permite compartir la misma promesa incluso entre clics del mismo evento.
    const attempt = Promise.resolve().then(async () => {
      try {
        await signOutCurrentSession(getSupabase())
        invalidateAuth()
        setUser(null)
        setRole('visitante')
        setUnauthorizedEmail(null)
        setLogoutSucceeded(true)
        setLoading(false)
        clearPostLoginNext()
        return true
      } catch {
        // No afirmar que se revocó una sesión si el SDK no lo confirmó.
        invalidateAuth()
        setLoading(false)
        setLogoutError('No se pudo confirmar el cierre de sesión. Comprueba tu conexión y vuelve a intentarlo. Si usas un equipo compartido, no lo dejes desatendido.')
        return false
      } finally {
        setLoggingOut(false)
        logoutInFlight.current = null
      }
    })
    logoutInFlight.current = attempt
    return attempt
  }, [invalidateAuth])

  const value = useMemo<AuthState>(() => {
    const authorized = user !== null && isStaff(role)
    return {
      role: authorized ? role : 'visitante',
      user: authorized ? user : null,
      username: authorized ? (user?.email ?? null) : null,
      loading: loading || loggingOut,
      loggingOut,
      logoutError,
      logoutSucceeded,
      configured: isSupabaseConfigured,
      unauthorizedEmail,
      signInWithGoogle,
      logout,
    }
  }, [user, role, loading, loggingOut, logoutError, logoutSucceeded, unauthorizedEmail, signInWithGoogle, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
