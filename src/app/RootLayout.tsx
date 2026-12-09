import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ScrollManager from './ScrollManager'
import '../styles/internal-pages.css'
import ErrorBoundary from '../components/ErrorBoundary'

/** Layout raíz: chrome persistente (nav/footer) + contenido ruteado. */
export default function RootLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div
      className="flex min-h-screen flex-col bg-background font-body text-foreground"
      onDragStartCapture={event => {
        // Solo imágenes: no interfiere con selección de texto ni carga de archivos.
        if (event.target instanceof HTMLImageElement) event.preventDefault()
      }}
    >
      <ScrollManager />
      <a href="#contenido-principal" className="site-skip-link">Saltar al contenido principal</a>
      <Navbar />
      {/* La barra fija mide 72px en móvil y 80px en escritorio.
          La portada ya reserva ese espacio dentro de su hero. */}
      <div id="contenido-principal" tabIndex={-1} className={`grow ${isHome ? '' : 'internal-routes pt-[72px] lg:pt-[80px]'}`}>
        <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
      </div>
      <Footer />
    </div>
  )
}
