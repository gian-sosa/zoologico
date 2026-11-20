import { Link } from 'react-router-dom'
import { CheckIcon } from '../../../components/icons.tsx'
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
        <div className="tickets-container">
          <h1>Entradas<br /><span>y un gran día.</span></h1>
        </div>
      </header>

      <div className="tickets-container tickets-content">
        <section id="tarifas" className="tickets-board" aria-labelledby="visit-tariffs-heading">
          <div className="tickets-board-main">
            <div className="tickets-board-heading">
              <h2 id="visit-tariffs-heading">Tarifas<br /><span>de la visita.</span></h2>
              <p>Ingreso y parqueo, en un solo lugar.</p>
            </div>
            <section className="tickets-rate-group" aria-labelledby="admission-heading" data-scroll-reveal>
              <h3 id="admission-heading">Ingreso de visitantes</h3>
              <dl className="tickets-price-list">{tariffs.map((t) => <div key={t.id}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </section>
            <section className="tickets-rate-group" aria-labelledby="parking-heading" data-scroll-reveal>
              <h3 id="parking-heading">Parqueo vehicular</h3>
              <dl className="tickets-price-list">{parking.map((t) => <div key={t.id}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </section>
            <div className="tickets-payment">
              <p>Entradas <strong>solo en boletería y en efectivo.</strong> No hay venta ni reserva online.</p>
              <TariffStatus status={status} onRetry={refresh} />
            </div>
          </div>
          <div className="tickets-school" data-scroll-reveal>
            <div>
              <h3>¿Vienes con tus estudiantes?</h3>
              <p>Descuento especial para instituciones educativas públicas.</p>
            </div>
            <Link to="/mesadepartes" className="tickets-button">Solicitar visita educativa<span className="sr-only"> en Mesa de Partes</span></Link>
          </div>
        </section>

        <section id="como-llegar" className="tickets-journey" aria-labelledby="visit-guide-heading" data-scroll-reveal>
          <h2 id="visit-guide-heading">Prepara tu visita.</h2>
          <div className="tickets-visit-layout">
            <div className="tickets-visit-location">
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
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="tickets-button">Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span></a>
            </div>
            <div className="tickets-visit-notes">
              <section aria-labelledby="visit-payment-heading">
                <h3 id="visit-payment-heading">En boletería</h3>
                <p>Lleva efectivo para pagar tus entradas al llegar. Si vienes en vehículo, revisa también las tarifas de parqueo.</p>
              </section>
              <section aria-labelledby="visit-map-heading">
                <h3 id="visit-map-heading">Durante el recorrido</h3>
                <p>Ubica los espacios del zoológico en el mapa y conserva tu boleto durante toda la visita.</p>
                <Link to="/explorar" className="tickets-button">Ver mapa del zoo</Link>
              </section>
            </div>
          </div>
        </section>

        <section className="tickets-care" aria-labelledby="visit-rules-heading">
          <div className="tickets-care-heading" data-scroll-reveal>
            <h2 id="visit-rules-heading">Antes de venir.<br /><span>Recuerda.</span></h2>
          </div>
          <ul className="tickets-rules">{VISITOR_RULES.map((rule, index) => <li key={rule} data-scroll-reveal="item" data-scroll-order={index % 3}><CheckIcon /><span>{rule}</span></li>)}</ul>
        </section>
      </div>
    </main>
  )
}
