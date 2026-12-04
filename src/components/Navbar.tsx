import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/auth.context'
import { MapPinIcon } from './icons'
import { isStaff } from '../features/auth/roles'
import './Navbar.css'

const links = [
  { to: '/', label: 'Inicio', match: (p: string) => p === '/' },
  { to: '/entradas', label: 'Entradas', match: (p: string) => p.startsWith('/entradas') },
  { to: '/explorar', label: 'Explorar', match: (p: string) => p.startsWith('/explorar') || p === '/explora' || p.startsWith('/mapa') || p.startsWith('/croquis') || p.startsWith('/fauna') },
  { to: '/nosotros', label: 'Nosotros', match: (p: string) => p.startsWith('/nosotros') },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [overHero, setOverHero] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const topRef = useRef<HTMLSpanElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { role, logout, loggingOut } = useAuth()
  const isAdmin = isStaff(role)
  const isHome = pathname === '/'
  const navigationLinks = isAdmin
    ? [...links, { to: '/administracion/panel', label: 'Panel', match: (p: string) => p.startsWith('/administracion') }]
    : links

  // En la portada el navbar es transparente sobre la imagen y se vuelve verde al hacer scroll.
  useEffect(() => {
    const top = topRef.current
    if (!isHome || !top || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setOverHero(entry?.isIntersecting ?? false))
    observer.observe(top)
    return () => observer.disconnect()
  }, [isHome])

  // Cerrar el menú al navegar, con Escape o al volver a escritorio.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        if (headerRef.current?.contains(document.activeElement)) menuButtonRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !headerRef.current?.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onChange = () => {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [])

  async function handleLogout() {
    const closed = await logout()
    setOpen(false)
    navigate(closed ? '/' : '/administracion', { replace: true })
  }

  return (
    <>
    <span ref={topRef} className="site-navbar-sentinel" aria-hidden="true" />
    <header ref={headerRef} className={`site-navbar${isHome && overHero && !open ? ' site-navbar--over-hero' : ''}`}>
      <nav aria-label="Navegación principal">
        <div className="site-navbar__bar">
          <Link
            to="/"
            draggable={false}
            onClick={() => setOpen(false)}
            className="site-navbar__brand"
            aria-label="Zoológico La Totorilla — inicio"
          >
            <img src="/logo-zoo.webp" alt="" width="48" height="48" draggable={false} className="site-navbar__logo" />
            <span className="site-navbar__name">
               <span>Parque Zoológico</span>
              <span>La Totorilla</span>
            </span>
          </Link>

          <ul className="site-navbar__links">
            {navigationLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} aria-current={link.match(pathname) ? 'page' : undefined} className="site-navbar__link">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="site-navbar__actions">
            {isAdmin && (
              <button type="button" disabled={loggingOut} onClick={handleLogout} className="site-navbar__logout">
                {loggingOut ? 'Cerrando…' : 'Salir'}
              </button>
            )}
            <Link
              to="/entradas"
              onClick={() => setOpen(false)}
              className="site-navbar__visit site-navbar__visit--desktop"
            >
              <MapPinIcon className="site-navbar__icon" />
              Planifica tu visita
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={open}
              aria-controls="menu-movil"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setOpen((v) => !v)}
              className="site-navbar__toggle"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="site-navbar__icon">
                {open ? (
                  <>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        <div id="menu-movil" hidden={!open} className="site-navbar__mobile">
          <ul className="site-navbar__mobile-links">
            {navigationLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  aria-current={link.match(pathname) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className="site-navbar__mobile-link"
                >
                  {link.to === '/administracion/panel' ? 'Panel de administración' : link.label}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="site-navbar__icon">
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </Link>
              </li>
            ))}
            {isAdmin && (
              <li>
                <button type="button" disabled={loggingOut} onClick={handleLogout} className="site-navbar__mobile-link site-navbar__mobile-logout">
                  {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
                </button>
              </li>
            )}
          </ul>
          <Link to="/entradas" onClick={() => setOpen(false)} className="site-navbar__visit site-navbar__visit--mobile">
            <MapPinIcon className="site-navbar__icon" />
            Planifica tu visita
          </Link>
        </div>
      </nav>
    </header>
    </>
  )
}
