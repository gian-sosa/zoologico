import { Link } from 'react-router-dom'
import { ArrowRightIcon, ClockIcon, LeafIcon, LockIcon, MapPinIcon } from './icons'
import { SITE } from '../shared/site'
import './Footer.css'

const footerLinks = [
  { to: '/mesadepartes', label: 'Mesa de Partes' },
  { to: '/libro-de-reclamaciones', label: 'Libro de Reclamaciones' },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-16">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" aria-label={`${SITE.name} — inicio`} className="inline-flex max-w-full items-center gap-3 rounded-lg">
              <img src="/logo-zoo.webp" alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-full bg-white object-contain" />
              <span className="site-footer__brand text-xl leading-tight font-semibold">
                <span className="site-footer__muted block text-sm font-normal">Parque Zoológico</span>
                La Totorilla
              </span>
            </Link>
            <p className="site-footer__muted mt-5 max-w-sm text-sm leading-7">
              Un encuentro con la vida silvestre en Ayacucho.
              Conoce, aprende y conecta con la naturaleza.
            </p>
            <p className="site-footer__muted mt-5 flex items-center gap-2 text-xs font-semibold tracking-wide">
              <LeafIcon className="size-4 shrink-0" />
              Conservación · Educación · Recreación
            </p>
          </div>

          <section aria-labelledby="footer-visit-heading">
            <h2 id="footer-visit-heading" className="site-footer__heading">Ven a visitarnos</h2>
            <dl className="site-footer__facts mt-4">
              <div>
                <dt className="site-footer__label">Horario de atención</dt>
                <dd className="mt-1.5 flex items-start gap-2 leading-relaxed">
                  <ClockIcon className="mt-0.5 size-4 shrink-0" />
                  {SITE.hours}
                </dd>
              </div>
              <div>
                <dt className="site-footer__label">Ubicación</dt>
                <dd className="mt-1.5 flex items-start gap-2 leading-relaxed">
                  <MapPinIcon className="mt-0.5 size-4 shrink-0" />
                  <address className="not-italic">{SITE.address}</address>
                </dd>
              </div>
            </dl>
          </section>

          <nav aria-labelledby="footer-services-heading">
            <h2 id="footer-services-heading" className="site-footer__heading">Trámites</h2>
            <ul className="site-footer__links mt-4">
              {footerLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="site-footer__nav-link text-sm">
                    {link.label}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="site-footer__bottom flex flex-col gap-5 border-t py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="site-footer__muted text-xs leading-relaxed">
            <p>© {new Date().getFullYear()} Universidad Nacional de San Cristóbal de Huamanga</p>
            <p className="mt-1">Facultad de Ciencias Biológicas · Ayacucho, Perú</p>
          </div>
          <Link to="/administracion" className="site-footer__link inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-md text-xs">
            <LockIcon className="size-4" />
            Acceso del personal
          </Link>
        </div>
      </div>
    </footer>
  )
}
