import { Link } from 'react-router-dom'
import {
  ClockIcon,
  ExternalLinkIcon,
  FacebookIcon,
  LeafIcon,
  LockIcon,
  MapPinIcon,
} from './icons'
import { SITE } from '../shared/site'
import './Footer.css'

const exploreLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/entradas', label: 'Entradas y Tarifas' },
  { to: '/explorar', label: 'Fauna y Croquis del Zoo' },
  { to: '/nosotros', label: 'Nuestro Equipo' },
]

const serviceLinks = [
  { to: '/mesadepartes', label: 'Mesa de Partes Virtual' },
  { to: '/libro-de-reclamaciones', label: 'Libro de Reclamaciones' },
  { to: '/mesadepartes', label: 'Visitas Educativas para Colegios' },
]

export default function Footer() {
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`

  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        {/* Main Grid: 4 columns */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.1fr_1.1fr] lg:gap-10 sm:py-16">
          {/* Columna 1: Marca & Misión */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              to="/"
              aria-label={`${SITE.name} — inicio`}
              className="inline-flex max-w-full items-center gap-3.5 rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-white"
            >
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-sm ring-2 ring-white/10">
                <img
                  src="/logo-zoo.webp"
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  className="size-full object-contain"
                />
              </div>
              <span className="site-footer__brand font-heading text-xl font-bold leading-tight tracking-tight">
                <span className="block text-xs font-semibold uppercase tracking-wider text-white/70">
                  Parque Zoológico
                </span>
                La Totorilla
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
              Centro de conservación, rescate de fauna y educación ambiental en Ayacucho. Espacio dedicado a la
              protección de especies silvestres y el fomento de la conciencia ecológica.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/90">
              <LeafIcon className="size-3.5 text-[#ffd264]" />
              <span>Conservación · Educación · Bienestar Animal</span>
            </div>
          </div>

          {/* Columna 2: Explorar */}
          <div>
            <h2 className="site-footer__heading">Explora el parque</h2>
            <ul className="site-footer__links">
              {exploreLinks.map((link) => (
                <li key={link.to + link.label}>
                  <Link to={link.to} className="site-footer__nav-link">
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna 3: Trámites & Redes */}
          <div>
            <nav aria-labelledby="footer-services-heading">
              <h2 id="footer-services-heading" className="site-footer__heading">
                Trámites y servicios
              </h2>
              <ul className="site-footer__links">
                {serviceLinks.map((link) => (
                  <li key={link.to + link.label}>
                    <Link to={link.to} className="site-footer__nav-link">
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="site-footer__social-block mt-6">
              <a
                href={SITE.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="site-footer__social"
              >
                <FacebookIcon className="size-4 shrink-0 text-[#ffd264]" />
                <span>Síguenos en Facebook</span>
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </div>
          </div>

          {/* Columna 4: Ubicación & Horario */}
          <section aria-labelledby="footer-visit-heading">
            <h2 id="footer-visit-heading" className="site-footer__heading">
              Horario y ubicación
            </h2>
            <dl className="site-footer__facts">
              <div>
                <dt className="site-footer__label">Horario de visita</dt>
                <dd className="site-footer__fact-value">
                  <ClockIcon className="mt-0.5 size-4 shrink-0 text-[#ffd264]" />
                  <span>{SITE.hoursLong}</span>
                </dd>
              </div>

              <div>
                <dt className="site-footer__label">Sede principal</dt>
                <dd className="site-footer__fact-value">
                  <MapPinIcon className="mt-0.5 size-4 shrink-0 text-[#ffd264]" />
                  <address className="not-italic leading-relaxed">{SITE.address}</address>
                </dd>
                <dd>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffd264] hover:underline"
                  >
                    <span>Abrir en Google Maps</span>
                    <ExternalLinkIcon className="size-3" />
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Bottom Bar: Copyright & Admin access */}
        <div className="site-footer__bottom flex flex-col gap-4 border-t py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs leading-relaxed text-white/65">
            <p className="font-medium text-white/80">
              © {new Date().getFullYear()} Universidad Nacional de San Cristóbal de Huamanga
            </p>
            <p className="mt-0.5">
              Facultad de Ciencias Biológicas · Ayacucho, Perú · Todos los derechos reservados.
            </p>
            <nav aria-label="Información legal" className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/politica-de-privacidad" className="site-footer__nav-link">Política de Privacidad</Link>
              <Link to="/condiciones-de-servicio" className="site-footer__nav-link">Condiciones de Servicio</Link>
            </nav>
          </div>

          <Link
            to="/administracion"
            className="site-footer__link inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl text-xs font-semibold"
          >
            <LockIcon className="size-3.5" />
            <span>Acceso del personal</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}
