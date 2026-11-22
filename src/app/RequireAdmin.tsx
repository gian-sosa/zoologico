import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../modules/auth/application/index'
import { RouteFallback } from '../components/RouteFallback'
import { isStaff } from '../features/auth/roles'

/** Solo personal autorizado (Supabase + cuenta institucional). El visitante es redirigido al login interno. */
export default function RequireAdmin({ children }: { children: React.JSX.Element }) {
  const { role, loading, logoutSucceeded } = useAuth()
  const location = useLocation()
  if (loading) {
    return <RouteFallback />
  }
  if (!isStaff(role)) {
    return <Navigate to={logoutSucceeded ? '/' : '/administracion'} replace state={{ from: location.pathname }} />
  }
  return children
}
