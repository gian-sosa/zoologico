import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import RootLayout from './RootLayout'
import RequireAdmin from './RequireAdmin'
import { RouteFallback } from '../components/RouteFallback'

// Code-splitting por ruta: el bundle inicial solo trae Home; el resto se carga bajo demanda.
const HomePage = lazy(() => import('../pages/HomePage'))
const AnimalPage = lazy(() => import('../modules/catalog/presentation/AnimalPage'))
const TicketsPage = lazy(() => import('../modules/tariffs/presentation/TicketsPage'))
const MesaDePartesPage = lazy(() => import('../modules/documents/presentation/MesaDePartesPage'))
const ClaimsPage = lazy(() => import('../modules/claims/presentation/ClaimsPage'))
const NosotrosPage = lazy(() => import('../modules/team/presentation/NosotrosPage'))
const MapaPage = lazy(() => import('../modules/catalog/presentation/MapaPage'))
const AdminLoginPage = lazy(() => import('../modules/auth/presentation/AdminLoginPage'))
const AdminDashboardPage = lazy(() => import('../pages/AdminDashboardPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const LegalPage = lazy(() => import('../pages/LegalPage'))

function LegacyAnimalRedirect() {
  const { slug } = useParams<{ slug: string }>()
  return <Navigate to={slug ? `/fauna/${slug}` : '/explorar#fauna'} replace />
}

function LegacyMapRedirect() {
  const { search, hash } = useLocation()
  return <Navigate to={`/explorar${search}${hash === '#directorio' ? '#fauna' : hash}`} replace />
}

export default function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="fauna" element={<Navigate to="/explorar#fauna" replace />} />
          <Route path="fauna/:slug" element={<AnimalPage />} />
          <Route path="entradas" element={<TicketsPage />} />
          <Route path="explorar" element={<MapaPage />} />
          <Route path="explora" element={<LegacyMapRedirect />} />
          <Route path="mapa" element={<LegacyMapRedirect />} />
          <Route path="croquis" element={<LegacyMapRedirect />} />
          <Route path="mesadepartes" element={<MesaDePartesPage />} />
          <Route path="mesa-de-partes" element={<Navigate to="/mesadepartes" replace />} />
          <Route path="libro-de-reclamaciones" element={<ClaimsPage />} />
          <Route path="nosotros" element={<NosotrosPage />} />
          <Route path="politica-de-privacidad" element={<LegalPage kind="privacy" />} />
          <Route path="condiciones-de-servicio" element={<LegalPage kind="terms" />} />
          {/* Redirecciones desde rutas anteriores */}
          <Route path="animales" element={<Navigate to="/explorar#fauna" replace />} />
          <Route path="animales/:slug" element={<LegacyAnimalRedirect />} />
          {/* Administración (rol administrador) */}
          <Route path="administracion" element={<AdminLoginPage />} />
          <Route
            path="administracion/panel"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />
          <Route path="404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
