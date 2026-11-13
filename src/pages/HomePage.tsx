import { Link } from 'react-router-dom'
import { useTariffs, formatTariff } from '../modules/tariffs/application/index'
import { VISITOR_RULES } from '../features/zoo/visitor-rules'
import { ZOO_HISTORY } from '../features/zoo/history.data'
import { SITE } from '../shared/site'
import './HomePage.css'
import TariffStatus from '../components/TariffStatus'
import VisitorVoices from '../components/VisitorVoices'
import HomeVideo from '../components/HomeVideo'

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
  check: <path d="m5 12 4 4L19 6" />,
}

function HomeIcon({ name }: { name: keyof typeof iconPaths }) {
  return <svg className="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>
}

export default function HomePage() {
  const { tariffs, parking, status, refresh } = useTariffs()
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`

  return (
    <main className="home-page">
      <section className="home-welcome" aria-labelledby="home-heading">
        <img src="/home/bienvenida.webp" alt="Ilustración de una llama entre montañas y vegetación de los Andes" width="1920" height="789" fetchPriority="high" className="home-hero-image" />
        <div className="home-container home-hero-content">
          <div className="home-intro">
            <h1 id="home-heading">Parque Zoológico <span>La Totorilla</span></h1>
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
          <div>
            <dt><HomeIcon name="clock" />Horario de atención</dt>
            <dd>{SITE.hours}</dd>
          </div>
          <div>
            <dt><HomeIcon name="pin" />Nos encuentras en</dt>
            <dd><a href="#como-llegar" className="home-inline-link">{SITE.address}</a></dd>
          </div>
          <div>
            <dt><HomeIcon name="ticket" />Ingreso al parque</dt>
            <dd>En boletería · Pago en efectivo</dd>
          </div>
        </dl>
      </div>

      <section id="visita" aria-labelledby="visit-heading" className="home-visit">
        <div className="home-container">
          <div className="home-section-heading home-visit-heading">
            <h2 id="visit-heading">Tu visita empieza aquí.</h2>
            <p>Horarios, ingreso y parqueo. Toda la información práctica para preparar tu día en La Totorilla.</p>
          </div>
          <div className="home-visit-directory">
            <section id="como-llegar" aria-label="Ubicación del zoológico" className="home-location">
              <figure>
                <img src="/home/entrada.webp" alt="Ingreso al Parque Zoológico La Totorilla, con su fachada verde y portón azul" width="1440" height="1084" loading="lazy" className="home-entrance-image" />
                <figcaption>
                  <h3>Te esperamos en Ayacucho</h3>
                  <p>{SITE.hoursLong}</p>
                  <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="home-button home-button--outline"><HomeIcon name="pin" />Cómo llegar en Google Maps<span className="sr-only"> (se abre en otra pestaña)</span></a>
                </figcaption>
              </figure>
            </section>

            <div id="tarifas" aria-labelledby="tariffs-heading" className="home-tariffs">
              <h3 id="tariffs-heading"><HomeIcon name="ticket" />Tarifas de la visita</h3>
              <div className="home-tariff-groups">
                <div className="home-admission">
                  <h4>Ingreso de visitantes</h4>
                  <dl className="home-price-list">
                    {tariffs.map((tariff) => (
                      <div key={tariff.id}><dt>{tariff.name}</dt><dd>{formatTariff(tariff.price)}</dd></div>
                    ))}
                  </dl>
                </div>
                <div className="home-parking">
                  <h4>Parqueo vehicular</h4>
                  <dl className="home-price-list">
                    {parking.map((tariff) => (
                      <div key={tariff.id}><dt>{tariff.name}</dt><dd>{formatTariff(tariff.price)}</dd></div>
                    ))}
                  </dl>
                </div>
              </div>
              <div className="home-tariff-footer">
                <p className="home-payment-note">Entradas <strong>solo en boletería y en efectivo.</strong> No hay venta ni reserva online.</p>
                <TariffStatus status={status} onRetry={refresh} />
                <a href="#antes-de-venir" className="home-button home-button--on-ink">Recomendaciones para tu visita</a>
              </div>
            </div>
          </div>
          <div className="home-school-visit">
            <HomeIcon name="school" />
            <div className="home-school-copy">
              <h3>¿Vienes con tus estudiantes?</h3>
              <p>Accede a un descuento especial para instituciones educativas públicas.</p>
            </div>
            <Link to="/mesadepartes" className="home-button home-button--outline">Solicitar visita educativa<span className="sr-only"> en Mesa de Partes</span></Link>
          </div>
        </div>
      </section>

      <section id="antes-de-venir" aria-labelledby="before-heading" className="home-practical home-container">
        <div className="home-section-heading">
          <h2 id="before-heading">Antes de venir</h2>
          <p>Ten a mano esta información para disfrutar del recorrido y cuidar el entorno.</p>
        </div>
        <div className="home-practical-grid">
          <div className="home-rules">
            <h3 className="sr-only">Normativa del visitante</h3>
            <ul>{VISITOR_RULES.map((rule) => <li key={rule}><HomeIcon name="check" /><span>{rule}</span></li>)}</ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="experience-heading" className="home-experience">
        <div className="home-container home-experience-grid">
          <div className="home-experience-copy">
            <h2 id="experience-heading">Conocer la fauna es el primer paso para cuidarla.</h2>
            <p>Más que una visita, una conexión con la naturaleza. Un espacio educativo y recreativo para aprender sobre la vida silvestre y compartir en familia.</p>
            <dl className="home-experience-points">
              {experiencePoints.map((point) => <div key={point.title}><dt>{point.title}</dt><dd>{point.text}</dd></div>)}
            </dl>
            <Link to="/explorar#fauna" className="home-button home-button--sun">Descubre nuestra fauna</Link>
          </div>
          <figure className="home-fauna-figure">
            <img src="/home/monochoro.webp" alt="Representación de un mono choro entre montañas y vegetación" width="960" height="468" loading="lazy" />
            <figcaption>Mono choro · Imagen ilustrativa del catálogo</figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="history-heading" className="home-history home-container">
        <div className="home-section-heading">
          <h2 id="history-heading">Nuestra historia</h2>
          <p>{ZOO_HISTORY.affiliation}</p>
        </div>
        <div className="home-history-content">
          <div className="home-history-intro">
            <h3>{ZOO_HISTORY.title}</h3>
            {ZOO_HISTORY.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
            <p className="home-editorial-note">Información histórica e institucional pendiente de validación.</p>
          </div>
          <div className="home-history-details">
            <details>
              <summary>Misión y visión <span className="home-disclosure-indicator" aria-hidden="true" /></summary>
              <div className="home-disclosure-content">
                <h4>Misión</h4><p>{ZOO_HISTORY.mission}</p>
                <h4>Visión</h4><p>{ZOO_HISTORY.vision}</p>
              </div>
            </details>
            <details>
              <summary>Nuestros valores <span className="home-disclosure-indicator" aria-hidden="true" /></summary>
              <dl className="home-disclosure-content home-values">
                {ZOO_HISTORY.values.map((value) => <div key={value.title}><dt>{value.title}</dt><dd>{value.text}</dd></div>)}
              </dl>
            </details>
            <details>
              <summary>Hitos del parque <span className="home-disclosure-indicator" aria-hidden="true" /></summary>
              <ol className="home-disclosure-content home-timeline">
                {ZOO_HISTORY.milestones.map((milestone) => <li key={milestone.year + milestone.title}><span>{milestone.year}</span><div><h4>{milestone.title}</h4><p>{milestone.text}</p></div></li>)}
              </ol>
            </details>
          </div>
        </div>
      </section>

      <HomeVideo />

      <VisitorVoices />

      <section aria-labelledby="close-heading" className="home-close">
        <div className="home-container home-close-inner">
          <div><h2 id="close-heading">Tu próxima parada: La Totorilla.</h2><p>Ven con tu familia o amigos. Te esperamos todos los días.</p></div>
          <a href="#visita" className="home-button home-button--ink">Planifica tu visita</a>
        </div>
      </section>
    </main>
  )
}
