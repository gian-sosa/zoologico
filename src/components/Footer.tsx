import { Link } from 'react-router-dom'
import { LeafIcon, LockIcon, MapPinIcon } from './icons'
import { SITE } from '../shared/site'
import './Footer.css'

const footerLinks = [
  { to: '/explorar', label: 'Explorar el zoológico' },
  { to: '/blog', label: 'Comunidad Totorilla' },
  { to: '/mesadepartes', label: 'Mesa de Partes' },
  { to: '/libro-de-reclamaciones', label: 'Libro de Reclamaciones' },
]

export default function Footer() {
  return (
    <footer className="site-footer text-center sm:text-left">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.4fr_1fr_0.9fr] lg:gap-14">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" aria-label={`${SITE.name} — inicio`} className="inline-flex max-w-full items-center gap-3 rounded-lg">
              <img src="/logo-zoo.png" alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-full bg-white object-contain" />
              <span className="site-footer__brand text-xl leading-tight font-semibold">
                <span className="site-footer__muted block text-sm font-normal">Parque Zoológico</span>
                La Totorilla
              </span>
            </Link>
            <p className="site-footer__muted mx-auto mt-5 max-w-sm text-sm leading-7 sm:mx-0">
              Un encuentro con la vida silvestre en Ayacucho.
              Conoce, aprende y conecta con la naturaleza.
            </p>
            <p className="site-footer__muted mt-5 flex items-center justify-center gap-2 text-xs font-semibold tracking-wide sm:justify-start">
              <LeafIcon className="size-4 shrink-0" />
              Conservación · Educación · Recreación
            </p>
          </div>

          <section aria-labelledby="footer-visit-heading">
            <h2 id="footer-visit-heading" className="text-lg font-semibold">Ven a visitarnos</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="site-footer__muted text-xs font-semibold tracking-wider uppercase">Horario de atención</dt>
                <dd className="mt-1.5 leading-relaxed">{SITE.hours}</dd>
              </div>
              <div>
                <dt className="site-footer__muted text-xs font-semibold tracking-wider uppercase">Ubicación</dt>
                <dd className="mt-1.5 flex items-start justify-center gap-2 leading-relaxed sm:justify-start">
                  <MapPinIcon className="mt-0.5 size-4 shrink-0" />
                  <address className="not-italic">{SITE.address}</address>
                </dd>
              </div>
            </dl>
            <Link to="/entradas" className="site-footer__cta mt-5 inline-flex min-h-11 items-center gap-3 px-5 py-2.5 text-sm font-bold">
              Ver tarifas de ingreso
            </Link>
            <p className="site-footer__muted mt-3 text-xs leading-relaxed">Entradas en boletería · Pago en efectivo</p>
          </section>

          <nav aria-labelledby="footer-explore-heading">
            <h2 id="footer-explore-heading" className="text-lg font-semibold">Explorar Totorilla</h2>
            <ul className="mt-3 space-y-1">
              {footerLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="site-footer__link inline-flex min-h-11 items-center rounded-md text-sm underline-offset-4 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="site-footer__bottom flex flex-col items-center gap-5 border-t py-6 sm:flex-row sm:justify-between">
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
