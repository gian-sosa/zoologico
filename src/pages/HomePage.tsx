import { Link } from 'react-router-dom'
import { useTariffs, formatTariff } from '../modules/tariffs/application/index'
import { ZOO_HISTORY } from '../features/zoo/history.data'
import { VISITOR_RULES } from '../features/zoo/visitor-rules'
import { SITE } from '../shared/site'
import './HomePage.css'
import './HomeContent.css'
import TariffStatus from '../components/TariffStatus'
import VisitorVoices from '../components/VisitorVoices'
import HomeVideo from '../components/HomeVideo'
import HomeHeroImage from '../components/HomeHeroImage'
import useHomeReveal from './useHomeReveal'

const experiencePoints = [
  {
    num: '01',
    badge: 'Convivencia',
    icon: 'users' as const,
    title: 'Para toda la familia',
    text: 'Diversión, descanso y aprendizaje natural para todas las edades.',
  },
  {
    num: '02',
    badge: 'Educación',
    icon: 'book' as const,
    title: 'Aprende jugando',
    text: 'Talleres educativos, charlas con especialistas y recorridos guiados.',
  },
  {
    num: '03',
    badge: 'Conservación',
    icon: 'heart' as const,
    title: 'Contribuyes',
    text: 'Tu visita apoya directamente la nutrición y conservación de especies.',
  },
]

const iconPaths = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  ticket: <><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Z" /><path d="M15 5v3m0 3v2m0 3v3" /></>,
  map: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z" /><path d="M9 3v16m6-14v16" /></>,
  school: <><path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6m4-2v7" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  book: <><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" /><path d="M6 6h10" /><path d="M6 10h10" /></>,
  heart: <><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></>,
  bus: <><rect width="16" height="16" x="4" y="3" rx="2" /><path d="M4 11h16" /><path d="M8 15h.01" /><path d="M16 15h.01" /><path d="m4 19 2 2" /><path d="m18 21 2-2" /></>,
}

function HomeIcon({ name }: { name: keyof typeof iconPaths }) {
  return <svg className="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>
}

export default function HomePage() {
  const homeRef = useHomeReveal()
  const { tariffs, parking, status, refresh } = useTariffs()
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`

  return (
    <main ref={homeRef} className="home-page">
      {/* PORTADA PRINCIPAL (HERO) */}
      <section className="home-welcome" aria-labelledby="home-heading">
        <HomeHeroImage />
        <div className="home-container home-hero-content">
          <div className="home-intro">
            <div className="home-hero-badge" data-home-reveal="rise">
              <span className="home-hero-badge-dot" aria-hidden="true" />
              <span>Patrimonio Natural de Ayacucho · UNSCH</span>
            </div>

            <h1 id="home-heading">
              Parque Zoológico <span>La <span className="home-intro-name">Totorilla</span></span>
            </h1>

            <div className="home-intro-copy">
              <p>
                Un encuentro íntimo con la vida silvestre en Ayacucho. Conservación, educación ambiental y naturaleza viva para toda la familia.
              </p>

              <div className="home-hero-highlights">
                <span className="home-hero-chip">🐾 +50 Especies</span>
                <span className="home-hero-chip">🌿 Hábitats protegidos</span>
                <span className="home-hero-chip">🕒 Lun – Dom 8:00 a 18:00</span>
              </div>

              <div className="home-intro-actions">
                <a href="#tarifas" className="home-button home-button--sun">
                  <span>Consulta las tarifas</span>
                  <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                </a>
                <Link to="/explorar" className="home-button home-button--outline">
                  <HomeIcon name="map" />
                  <span>Ver mapa del zoo</span>
                </Link>
              </div>
            </div>
          </div>

          <a href="#encounter-heading" aria-label="Desplazarse hacia abajo para ver más contenido" className="home-hero-scroll">
            <span className="home-hero-scroll-mouse">
              <span className="home-hero-scroll-wheel" />
            </span>
            <span className="home-hero-scroll-text">Explorar</span>
          </a>
        </div>
      </section>

      {/* DATOS ESENCIALES */}
      <div className="home-essentials">
        <dl className="home-container home-essentials-list">
          <div data-home-reveal="rise">
            <dt><span className="home-essential-icon"><HomeIcon name="clock" /></span>Horario de atención</dt>
            <dd>{SITE.hours}</dd>
          </div>
          <div data-home-reveal="rise" data-home-order="1">
            <dt><span className="home-essential-icon"><HomeIcon name="pin" /></span>Nos encuentras en</dt>
            <dd><a href="#como-llegar" className="home-inline-link">{SITE.address}</a></dd>
          </div>
          <div data-home-reveal="rise" data-home-order="2">
            <dt><span className="home-essential-icon"><HomeIcon name="ticket" /></span>Ingreso al parque</dt>
            <dd>En boletería · Pago en efectivo</dd>
          </div>
        </dl>
      </div>

      {/* CONTENIDO PRINCIPAL */}
      <div className="home-content">
        {/* SECCIÓN ENCUENTRO / EXPERIENCIA */}
        <section aria-labelledby="encounter-heading" className="home-encounter">
          <div className="home-container">
            <div className="home-encounter-heading">
              <div>
                <span className="home-section-kicker" data-home-reveal="rise">Biodiversidad y Naturaleza</span>
                <h2 id="encounter-heading" data-home-reveal="rise">Un día juntos.<br /><span>Un mundo por descubrir.</span></h2>
              </div>
              <Link to="/explorar#fauna" className="home-content-button" data-home-reveal="rise" data-home-order="1">Descubre nuestra fauna</Link>
            </div>

            <figure className="home-encounter-photo" data-home-reveal="media">
              <img src="/home/familia.webp" alt="Representación de un mono choro entre montañas y vegetación" width="960" height="468" loading="lazy" />
              <figcaption>
                <p>Conocer la fauna es el primer paso para cuidarla.</p>
                <span>Hábitats enriquecidos y cuidado veterinario constante en Ayacucho</span>
              </figcaption>
            </figure>

            <dl className="home-experience-list">
              {experiencePoints.map((point, index) => (
                <div key={point.title} data-home-reveal="rise" data-home-order={index} className="home-experience-card">
                  <dt>
                    <div className="home-experience-card-top">
                      <span className="home-experience-icon"><HomeIcon name={point.icon} /></span>
                      <span className="home-experience-badge">{point.num} · {point.badge}</span>
                    </div>
                    {point.title}
                  </dt>
                  <dd>{point.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* SECCIÓN VISITA Y TARIFAS */}
        <section id="visita" aria-labelledby="visit-heading" className="home-visit-guide home-container">
          <div id="tarifas" className="home-visit-board">
            <div className="home-visit-board-main">
              <div className="home-visit-board-heading" data-home-reveal="rise">
                <span className="home-visit-board-badge">Planifica tu visita</span>
                <h2 id="visit-heading">Prepara<br /><span>un gran día.</span></h2>
                <p>Tarifario oficial de ingreso peatonal y parqueo vehicular, todo en un solo lugar.</p>
              </div>

              <section aria-labelledby="admission-heading" className="home-rate-group">
                <h3 id="admission-heading" data-home-reveal="rise">Ingreso al parque</h3>
                <dl className="home-rate-list">
                  {tariffs.map((tariff, index) => (
                    <div key={tariff.id} data-home-reveal="row" data-home-order={Math.min(index, 3)}>
                      <dt>{tariff.name}</dt>
                      <dd>{formatTariff(tariff.price)}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="parking-heading" className="home-rate-group">
                <h3 id="parking-heading" data-home-reveal="rise">Parqueo vehicular</h3>
                <dl className="home-rate-list">
                  {parking.map((tariff, index) => (
                    <div key={tariff.id} data-home-reveal="row" data-home-order={Math.min(index, 3)}>
                      <dt>{tariff.name}</dt>
                      <dd>{formatTariff(tariff.price)}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <div className="home-visit-payment" data-home-reveal="fade">
                <p>
                  <HomeIcon name="ticket" />
                  <span>Entradas <strong>solo en boletería física y en efectivo.</strong> No se requiere reserva online.</span>
                </p>
                <TariffStatus status={status} onRetry={refresh} />
              </div>
            </div>

            <div className="home-school-invitation" data-home-reveal="fade">
              <HomeIcon name="school" />
              <div>
                <h3>El aula también está en la naturaleza.</h3>
                <p>Descuento especial para instituciones educativas públicas.</p>
              </div>
              <Link to="/mesadepartes" className="home-content-button">
                Solicitar visita educativa<span className="sr-only"> en Mesa de Partes</span>
              </Link>
            </div>
          </div>

          {/* CÓMO LLEGAR */}
          <section id="como-llegar" aria-labelledby="arrival-heading" className="home-arrival">
            <img src="/home/entrada.webp" alt="Ingreso al Parque Zoológico La Totorilla, con su fachada verde y portón azul" width="1440" height="1084" loading="lazy" data-home-reveal="media" />
            <div className="home-arrival-copy" data-home-reveal="from-right">
              <span className="home-section-kicker">Acceso y Transporte</span>
              <h3 id="arrival-heading">Nos vemos en La Totorilla.</h3>
              <div className="home-arrival-info">
                <p><span className="home-arrival-icon"><HomeIcon name="pin" /></span><span><strong>Ubicación:</strong> {SITE.address}</span></p>
                <p><span className="home-arrival-icon"><HomeIcon name="clock" /></span><span><strong>Atención:</strong> {SITE.hoursLong}</span></p>
                <p><span className="home-arrival-icon"><HomeIcon name="bus" /></span><span><strong>Transporte público:</strong> Ruta 16 (Corredor Azul).</span></p>
              </div>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="home-maps-link">
                <svg className="home-maps-icon" viewBox="0 0 92.3 132.3" aria-hidden="true" focusable="false">
                  <path fill="#1a73e8" d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z" />
                  <path fill="#ea4335" d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z" />
                  <path fill="#4285f4" d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3" />
                  <path fill="#fbbc04" d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3" />
                  <path fill="#34a853" d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2" />
                </svg>
                Cómo llegar en Google Maps<span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </div>
          </section>

          {/* NORMAS DE VISITA */}
          <section id="antes-de-venir" aria-labelledby="before-heading" className="home-care">
            <div className="home-care-header" data-home-reveal="rise">
              <span className="home-section-kicker">Visita Responsable</span>
              <h2 id="before-heading">Antes de venir <br/><span>Recuerda.</span></h2>
              <p className="home-care-subtitle">Pautas esenciales para proteger la salud de nuestra fauna y asegurar un recorrido grato para todos.</p>
            </div>
            <ul className="home-care-rules">
              {VISITOR_RULES.map((rule, index) => (
                <li key={rule} data-home-reveal="rise" data-home-order={Math.min(index, 3)}>
                  <span className="home-care-rule-text">{rule}</span>
                </li>
              ))}
            </ul>
          </section>
        </section>

        {/* HISTORIA E IDENTIDAD INSTITUCIONAL */}
        <section aria-labelledby="history-heading" className="home-history">
          <div className="home-container">
            <div className="home-history-heading" data-home-reveal="rise">
              <span className="home-section-kicker">Trayectoria y Vocación</span>
              <h2 id="history-heading">Nuestra historia.<br /><span>Lo que nos mueve.</span></h2>
            </div>

            <div className="home-history-intro">
              <div className="home-history-copy" data-home-reveal="from-left">
                <h3>{ZOO_HISTORY.title}</h3>
                {ZOO_HISTORY.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
                <p className="home-affiliation">{ZOO_HISTORY.affiliation}</p>
              </div>
              <HomeVideo />
            </div>

            <div className="home-purpose-statements">
              <section aria-labelledby="mission-heading" data-home-reveal="from-left">
                <div className="home-purpose-header">
                  <span className="home-purpose-tag">Propósito</span>
                  <span className="home-purpose-emblem" aria-hidden="true">🌱</span>
                </div>
                <h3 id="mission-heading">Nuestra misión</h3>
                <p>{ZOO_HISTORY.mission}</p>
              </section>
              <section aria-labelledby="vision-heading" data-home-reveal="from-right" data-home-order="1">
                <div className="home-purpose-header">
                  <span className="home-purpose-tag">Proyección</span>
                  <span className="home-purpose-emblem" aria-hidden="true">🌿</span>
                </div>
                <h3 id="vision-heading">Nuestra visión</h3>
                <p>{ZOO_HISTORY.vision}</p>
              </section>
            </div>

            <section aria-labelledby="values-heading" className="home-values">
              <div className="home-values-header" data-home-reveal="rise">
                <span className="home-section-kicker">Cultura y Principios</span>
                <h3 id="values-heading">Nuestros valores</h3>
              </div>
              <dl>
                {ZOO_HISTORY.values.map((value, index) => (
                  <div key={value.title} data-home-reveal="rise" data-home-order={index} className="home-value-card">
                    <dt>
                      <span className="home-value-num">0{index + 1}</span>
                      <span className="home-value-title">{value.title}</span>
                    </dt>
                    <dd>{value.text}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="milestones-heading" className="home-milestones">
              <div className="home-milestones-header" data-home-reveal="rise">
                <span className="home-section-kicker">Línea de Tiempo</span>
                <h3 id="milestones-heading">Hitos del parque</h3>
              </div>
              <ol>
                {ZOO_HISTORY.milestones.map((milestone, index) => (
                  <li key={milestone.year + milestone.title} data-home-reveal="timeline" data-home-order={index}>
                    <span className="home-milestone-year">{milestone.year}</span>
                    <h4>{milestone.title}</h4>
                    <p>{milestone.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </section>

        {/* TESTIMONIOS */}
        <VisitorVoices />
      </div>
    </main>
  )
}
