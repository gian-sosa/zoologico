import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { ArrowRightIcon } from '../components/icons'
import { useTariffs, formatTariff } from '../features/tickets/prices.store'
import { VISITOR_RULES } from '../features/zoo/visitor-rules'
import { SITE } from '../shared/site'
import TariffStatus from '../components/TariffStatus'

const steps = [
  { title: 'Llega al zoológico', text: 'Estamos en Vía Evitamiento, Huamanga, Ayacucho. Abrimos todos los días de 8:00 a 18:00.' },
  { title: 'Paga en boletería', text: 'Las entradas se venden solo en boletería y en efectivo. No hay venta ni reserva online.' },
  { title: 'Disfruta tu visita', text: 'Conserva tu ticket durante el recorrido. Cada entrada apoya el rescate de nuestra fauna.' },
]

export default function TicketsPage() {
  const { tariffs, parking, status, refresh } = useTariffs()
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`

  return (
    <main className="inner-container">
      <PageHeader title="Entradas y tarifas" description="Todo listo para tu día en La Totorilla. Consulta los precios y prepara tu visita: las entradas se compran únicamente en boletería y en efectivo, sin reservas online." />

      <div className="visit-directory">
        <section className="visit-information" aria-labelledby="visit-info-heading">
          <h2 id="visit-info-heading">Te esperamos en Ayacucho</h2>
          <dl className="visit-facts">
            <div><dt>Horario de atención</dt><dd>{SITE.hoursLong}</dd></div>
            <div><dt>Nos encuentras en</dt><dd>{SITE.address}</dd></div>
          </dl>
          <div className="visit-links">
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inner-link">Cómo llegar <ArrowRightIcon /><span className="sr-only"> (se abre en otra pestaña)</span></a>
            <Link to="/explora" className="inner-link">Ver mapa del zoo <ArrowRightIcon /></Link>
          </div>
          <div className="visit-school">
            <h3>¿Vienes con tus estudiantes?</h3>
            <p>Descuento especial para instituciones educativas públicas.</p>
            <Link to="/mesadepartes" className="inner-link">Presentar solicitud en Mesa de Partes <ArrowRightIcon /></Link>
          </div>
        </section>

        <section className="visit-tariffs" aria-labelledby="visit-tariffs-heading">
          <h2 id="visit-tariffs-heading">Tarifas de la visita</h2>
          <div className="visit-tariff-groups">
            <div>
              <h3>Ingreso de visitantes</h3>
              <dl className="visit-price-list">{tariffs.map((t) => <div key={t.id}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </div>
            <div>
              <h3>Parqueo vehicular</h3>
              <dl className="visit-price-list">{parking.map((t) => <div key={t.id}><dt>{t.name}</dt><dd>{formatTariff(t.price)}</dd></div>)}</dl>
            </div>
          </div>
          <p className="visit-payment">Pago <strong>solo en efectivo</strong> en la boletería del recinto. No hay venta ni reserva online.</p>
          <TariffStatus status={status} onRetry={refresh} />
        </section>
      </div>

      <section className="inner-section" aria-labelledby="visit-steps-heading">
        <h2 id="visit-steps-heading">Tu visita, paso a paso</h2>
        <ol className="visit-steps">{steps.map((step) => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
      </section>

      <section className="inner-section" aria-labelledby="visit-rules-heading">
        <h2 id="visit-rules-heading">Antes de venir</h2>
        <p>Para una visita segura y una buena convivencia con nuestra fauna, ten en cuenta estas normas durante tu recorrido.</p>
        <ul className="visit-rules">{VISITOR_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ul>
      </section>
    </main>
  )
}
