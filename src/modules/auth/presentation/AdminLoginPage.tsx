import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LockIcon, PawIcon } from '../../../components/icons'
import './AdminLoginPage.css'
import PageHeader from '../../../components/PageHeader.tsx'
import { useAuth } from '../application/index'
import { safePostLoginPath } from '../../../features/auth/redirect'
import { isStaff } from '../../../features/auth/roles'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.3H12v4.5h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.1.1 3.5 2.7.2.1c2.2-2 3.8-5.2 3.8-8.9Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5l-.1.1-3.6 2.8v.1C3.5 21.3 7.5 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.1-.1-3.6-2.8-.1.1C.5 8.6 0 10.2 0 12s.5 3.4 1.4 4.9l3.8-2.5Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.6c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.5 0 3.5 2.7 1.4 6.7l3.8 2.9c.9-2.9 3.6-5 6.8-5Z"
      />
    </svg>
  )
}

export default function AdminLoginPage() {
  const { role, loading, configured, unauthorizedEmail, signInWithGoogle, logoutError, logout, loggingOut } = useAuth()
  const location = useLocation() as { state?: { from?: string } }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const destination = safePostLoginPath(location.state?.from)

  if (!loading && isStaff(role) && !logoutError) {
    return <Navigate to={destination} replace />
  }

  async function handleGoogleLogin() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const oauthError = await signInWithGoogle(destination)
      if (oauthError) setError(oauthError)
      // Si no hay error, el navegador redirige a Google y vuelve directo al destino.
    } catch {
      setError('No se pudo iniciar sesión. Comprueba tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="staff-login">
      <div className="staff-login-shell">
        <div className="staff-login-tracks" aria-hidden="true">
          <PawIcon className="staff-login-paw staff-login-paw--one" />
          <PawIcon className="staff-login-paw staff-login-paw--two" />
          <PawIcon className="staff-login-paw staff-login-paw--three" />
        </div>
        <section className="staff-login-content" aria-label="Inicio de sesión">
        <div className="staff-login-lock" aria-hidden="true"><LockIcon className="size-6" /></div>
      <PageHeader
        title="Acceso interno"
        description="Inicia sesión con tu cuenta institucional de Google."
      />

      <div className="login-actions">

        {!configured && (
          <p role="alert" className="login-alert">
            El acceso no está disponible en este momento. Contacta con el administrador del sistema.
          </p>
        )}
        {unauthorizedEmail && (
          <p role="alert" className="login-alert">
            No se pudo autorizar a {unauthorizedEmail}. Usa tu cuenta institucional de Google y solicita el acceso al responsable del sistema.
          </p>
        )}
        {error && (
          <p role="alert" className="login-alert">
            {error}
          </p>
        )}
        {logoutError && <div role="alert" className="login-alert">
          <p>{logoutError}</p>
          <button type="button" disabled={loggingOut} onClick={() => { void logout() }} className="text-action mt-2 min-h-11">Reintentar cierre de sesión</button>
        </div>}
        {loading && (
          <p role="status" className="login-status">
            Verificando sesión…
          </p>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={busy || loading || !configured}
          className="login-google-button"
        >
          <GoogleIcon />
          {busy ? 'Redirigiendo a Google…' : 'Continuar con Google'}
        </button>

        <p className="login-notice">
          Solo para personal autorizado.
        </p>
        <p className="staff-login-help">La cuenta institucional no concede permisos automáticamente. Si necesitas acceso, solicítalo al responsable del sistema.</p>
      </div>
      </section>
      </div>
    </main>
  )
}
