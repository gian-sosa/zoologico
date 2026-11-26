import { Link } from 'react-router-dom'
import { ArrowRightIcon, CheckIcon, TicketIcon } from '../../../components/icons.tsx'
import { useTariffs, formatTariff } from '../application/index'
import { VISITOR_RULES } from '../../../features/zoo/visitor-rules.ts'
import { SITE } from '../../../shared/site.ts'
import TariffStatus from '../../../components/TariffStatus.tsx'
import './TicketsPage.css'
import useScrollReveal from '../../../shared/useScrollReveal'

export default function TicketsPage() {
  const revealRef = useScrollReveal()
  const { tariffs, parking, status, refresh } = useTariffs()
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`

  return (
    <main ref={revealRef} className="tickets-page">
      <header className="tickets-intro">
        <div className="tickets-container tickets-intro-container">
          <div className="tickets-intro-kicker">
            <span className="tickets-kicker-dot" aria-hidden="true" />
            <span>Tarifas y Visita · UNSCH</span>
          </div>
          <h1>Tu aventura empieza aquí.<br /><span>Entradas y tarifas.</span></h1>
          <p className="tickets-intro-lead">
            Adquiere tus boletos directamente en boletería física al llegar. Conoce las tarifas de ingreso, opciones de parqueo vehicular y las normas para un recorrido seguro.
          </p>
          <div className="tickets-intro-pills" role="group" aria-label="Aspectos de la visita">
            <span className="tickets-pill">
              <TicketIcon className="size-4" />
              <span>Boletería física en efectivo</span>
            </span>
            <span className="tickets-pill">
              <span className="tickets-pill-dot" aria-hidden="true" />
              <span>Tarifas escolares especiales</span>
            </span>
            <span className="tickets-pill">
              <span>🚗 Parqueo vehicular disponible</span>
            </span>
          </div>
        </div>
      </header>

      <div className="tickets-container tickets-content">
        <section id="tarifas" className="tickets-board" aria-labelledby="visit-tariffs-heading">
          <div className="tickets-board-main">
            <div className="tickets-board-heading" data-scroll-reveal="fade">
              <span className="tickets-board-badge">Tarifario oficial</span>
              <h2 id="visit-tariffs-heading">Tarifas<br /><span>de la visita.</span></h2>
              <p>Ingreso y parqueo, en un solo lugar.</p>
            </div>
            <section className="tickets-rate-group" aria-labelledby="admission-heading">
              <h3 id="admission-heading" data-scroll-reveal="fade">Ingreso de visitantes</h3>
              <dl className="tickets-price-list">{tariffs.map((t, index) => <div key={t.id} data-scroll-reveal="item" data-scroll-order={index}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </section>
            <section className="tickets-rate-group" aria-labelledby="parking-heading">
              <h3 id="parking-heading" data-scroll-reveal="fade">Parqueo vehicular</h3>
              <dl className="tickets-price-list">{parking.map((t, index) => <div key={t.id} data-scroll-reveal="item" data-scroll-order={index}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </section>
            <div className="tickets-payment" data-scroll-reveal="fade">
              <p><TicketIcon /><span>Entradas <strong>solo en boletería y en efectivo.</strong> No hay venta ni reserva online.</span></p>
              <TariffStatus status={status} onRetry={refresh} />
            </div>
          </div>
          <div className="tickets-school" data-scroll-reveal="fade">
            <svg className="tickets-school-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6m4-2v7" /></svg>
            <div>
              <h3>¿Vienes con tus estudiantes?</h3>
              <p>Descuento especial para instituciones educativas públicas.</p>
            </div>
            <Link to="/mesadepartes" className="tickets-button">Solicitar visita educativa<span className="sr-only"> en Mesa de Partes</span></Link>
          </div>
        </section>

        <section id="como-llegar" className="tickets-journey" aria-labelledby="visit-guide-heading" data-scroll-reveal>
          <h2 id="visit-guide-heading" data-scroll-reveal="fade">Prepara tu visita.</h2>
          <div className="tickets-visit-layout">
            <div className="tickets-visit-location" data-scroll-reveal>
              <dl className="tickets-visit-details">
                <div>
                  <dt>Horario de atención</dt>
                  <dd>{SITE.hours}</dd>
                </div>
                <div>
                  <dt>Ubicación</dt>
                  <dd>{SITE.address}</dd>
                </div>
              </dl>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="tickets-button">Cómo llegar<ArrowRightIcon /><span className="sr-only"> (se abre en otra pestaña)</span></a>
            </div>
            <div className="tickets-visit-notes">
              <section aria-labelledby="visit-payment-heading" data-scroll-reveal>
                <h3 id="visit-payment-heading">En boletería</h3>
                <p>Lleva efectivo para pagar tus entradas al llegar. Si vienes en vehículo, revisa también las tarifas de parqueo.</p>
              </section>
              <section aria-labelledby="visit-map-heading" data-scroll-reveal>
                <h3 id="visit-map-heading">Durante el recorrido</h3>
                <p>Ubica los espacios del zoológico en el mapa y conserva tu boleto durante toda la visita.</p>
                <Link to="/explorar" className="tickets-button tickets-button--outline">Ver mapa del zoo<ArrowRightIcon /></Link>
              </section>
            </div>
          </div>
        </section>

        <section className="tickets-care" aria-labelledby="visit-rules-heading">
          <div className="tickets-care-heading" data-scroll-reveal>
            <div>
              <span className="tickets-care-kicker">Normas de convivencia</span>
              <h2 id="visit-rules-heading">Antes de venir.<br /><span>Recuerda.</span></h2>
            </div>
            <p>Por la seguridad de los animales y la tranquilidad de todos los visitantes, ayúdanos a preservar nuestro ecosistema cumpliendo estas pautas.</p>
          </div>
          <ul className="tickets-rules">{VISITOR_RULES.map((rule, index) => <li key={rule} data-scroll-reveal="item" data-scroll-order={index % 3}><CheckIcon /><span>{rule}</span></li>)}</ul>
        </section>
      </div>
    </main>
  )
}
