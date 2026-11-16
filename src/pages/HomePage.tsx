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
import useHomeReveal from './useHomeReveal'

const experiencePoints = [
  { title: 'Para toda la familia', text: 'Diversión y aprendizaje para todas las edades.' },
  { title: 'Aprende jugando', text: 'Talleres, charlas y recorridos guiados.' },
  { title: 'Contribuyes', text: 'Tu visita apoya la conservación de especies.' },
]

const iconPaths = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  ticket: <><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Z" /><path d="M15 5v3m0 3v2m0 3v3" /></>,
  map: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z" /><path d="M9 3v16m6-14v16" /></>,
  school: <><path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6m4-2v7" /></>,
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
      <section className="home-welcome" aria-labelledby="home-heading">
        <img src="/home/bienvenida.webp" alt="Jaguar caminando entre la vegetación de la selva" width="1957" height="804" fetchPriority="high" className="home-hero-image" />
        <div className="home-container home-hero-content">
          <div className="home-intro">
            <h1 id="home-heading">Parque Zoológico <span>La <span className="home-intro-name">Totorilla</span></span></h1>
            <div className="home-intro-copy">
              <p>Un encuentro con la vida silvestre en Ayacucho. Conservación, educación y naturaleza para toda la familia.</p>
              <div className="home-intro-actions">
                <a href="#tarifas" className="home-button home-button--sun">Consulta las tarifas</a>
                <Link to="/explorar" className="home-button home-button--outline"><HomeIcon name="map" />Ver mapa del zoo</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="home-essentials">
        <dl className="home-container home-essentials-list">
          <div data-home-reveal="rise">
            <dt><HomeIcon name="clock" />Horario de atención</dt>
            <dd>{SITE.hours}</dd>
          </div>
          <div data-home-reveal="rise" data-home-order="1">
            <dt><HomeIcon name="pin" />Nos encuentras en</dt>
            <dd><a href="#como-llegar" className="home-inline-link">{SITE.address}</a></dd>
          </div>
          <div data-home-reveal="rise" data-home-order="2">
            <dt><HomeIcon name="ticket" />Ingreso al parque</dt>
            <dd>En boletería · Pago en efectivo</dd>
          </div>
        </dl>
      </div>

      <div className="home-content">
        <section aria-labelledby="encounter-heading" className="home-encounter">
          <div className="home-container">
            <div className="home-encounter-heading">
              <h2 id="encounter-heading" data-home-reveal="rise">Un día juntos.<br /><span>Un mundo por descubrir.</span></h2>
              <Link to="/explorar#fauna" className="home-content-button" data-home-reveal="rise" data-home-order="1">Descubre nuestra fauna</Link>
            </div>
            <figure className="home-encounter-photo" data-home-reveal="media">
              <img src="/home/familia.webp" alt="Representación de un mono choro entre montañas y vegetación" width="960" height="468" loading="lazy" />
              <figcaption>
                <p>Conocer la fauna es el primer paso para cuidarla.</p>
              </figcaption>
            </figure>
            <dl className="home-experience-list">
              {experiencePoints.map((point, index) => (
                <div key={point.title} data-home-reveal="rise" data-home-order={index}><dt>{point.title}</dt><dd>{point.text}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section id="visita" aria-labelledby="visit-heading" className="home-visit-guide home-container">
          <div id="tarifas" className="home-visit-board">
            <div className="home-visit-board-main">
              <div className="home-visit-board-heading" data-home-reveal="rise">
                <h2 id="visit-heading">Prepara<br /><span>un gran día.</span></h2>
                <p>Ingreso y parqueo, en un solo lugar.</p>
              </div>
              <section aria-labelledby="admission-heading" className="home-rate-group">
                <h3 id="admission-heading" data-home-reveal="rise">Ingreso al parque</h3>
                <dl className="home-rate-list">
                  {tariffs.map((tariff, index) => <div key={tariff.id} data-home-reveal="row" data-home-order={Math.min(index, 3)}><dt>{tariff.name}</dt><dd>{formatTariff(tariff.price)}</dd></div>)}
                </dl>
              </section>
              <section aria-labelledby="parking-heading" className="home-rate-group">
                <h3 id="parking-heading" data-home-reveal="rise">Parqueo vehicular</h3>
                <dl className="home-rate-list">
                  {parking.map((tariff, index) => <div key={tariff.id} data-home-reveal="row" data-home-order={Math.min(index, 3)}><dt>{tariff.name}</dt><dd>{formatTariff(tariff.price)}</dd></div>)}
                </dl>
              </section>
              <div className="home-visit-payment" data-home-reveal="fade">
                <p><HomeIcon name="ticket" /><span>Entradas <strong>solo en boletería y en efectivo.</strong> No hay venta ni reserva online.</span></p>
                <TariffStatus status={status} onRetry={refresh} />
              </div>
            </div>
            <div className="home-school-invitation" data-home-reveal="fade">
              <HomeIcon name="school" />
              <div>
                <h3>El aula también está en la naturaleza.</h3>
                <p>Descuento especial para instituciones educativas públicas.</p>
              </div>
              <Link to="/mesadepartes" className="home-content-button">Solicitar visita educativa<span className="sr-only"> en Mesa de Partes</span></Link>
            </div>
          </div>

          <section id="como-llegar" aria-labelledby="arrival-heading" className="home-arrival">
            <img src="/home/entrada.webp" alt="Ingreso al Parque Zoológico La Totorilla, con su fachada verde y portón azul" width="1440" height="1084" loading="lazy" data-home-reveal="media" />
            <div className="home-arrival-copy" data-home-reveal="from-right">
              <h3 id="arrival-heading">Nos vemos en La Totorilla.</h3>
              <p>{SITE.address}</p>
              <p>{SITE.hoursLong}</p>
              <p>Transporte público: Ruta 16 (Corredor Azul).</p>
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

          <section id="antes-de-venir" aria-labelledby="before-heading" className="home-care">
            <h2 id="before-heading" data-home-reveal="rise">Antes de venir <br/><span>Recuerda.</span></h2>
            <ul className="home-care-rules">
              {VISITOR_RULES.map((rule, index) => <li key={rule} data-home-reveal="rise" data-home-order={Math.min(index, 3)}>{rule}</li>)}
            </ul>
          </section>
        </section>

        <section aria-labelledby="history-heading" className="home-history">
          <div className="home-container">
            <div className="home-history-heading" data-home-reveal="rise">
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
                <h3 id="mission-heading">Nuestra misión</h3>
                <p>{ZOO_HISTORY.mission}</p>
              </section>
              <section aria-labelledby="vision-heading" data-home-reveal="from-right" data-home-order="1">
                <h3 id="vision-heading">Nuestra visión</h3>
                <p>{ZOO_HISTORY.vision}</p>
              </section>
            </div>

            <section aria-labelledby="values-heading" className="home-values">
              <h3 id="values-heading" data-home-reveal="rise">Nuestros valores</h3>
              <dl>
                {ZOO_HISTORY.values.map((value, index) => <div key={value.title} data-home-reveal="rise" data-home-order={index}><dt>{value.title}</dt><dd>{value.text}</dd></div>)}
              </dl>
            </section>

            <section aria-labelledby="milestones-heading" className="home-milestones">
              <h3 id="milestones-heading" data-home-reveal="rise">Hitos del parque</h3>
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

        <VisitorVoices />
      </div>
    </main>
  )
}
