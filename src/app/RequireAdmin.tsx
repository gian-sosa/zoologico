import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../modules/auth/application/index'
import { RouteFallback } from '../components/RouteFallback'

/** Solo rol administrador (Supabase + cuenta institucional). El visitante es redirigido al login interno. */
export default function RequireAdmin({ children }: { children: React.JSX.Element }) {
  const { role, loading, logoutSucceeded } = useAuth()
  const location = useLocation()
  if (loading) {
    return <RouteFallback />
  }
  if (role !== 'administrador') {
    return <Navigate to={logoutSucceeded ? '/' : '/administracion'} replace state={{ from: location.pathname }} />
  }
  return children
}
