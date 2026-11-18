import { VISIT_STATES } from '../../../../shared/fauna.mjs'
import type { VisitState } from '../domain/index'

export default function VisitStatus({status}:{status:VisitState}) {
  return <span className={`visit-status visit-status--${status}`}><span aria-hidden="true" className="visit-status__dot" />{VISIT_STATES[status]}</span>
}
export function VisitLegend() {
  return <div className="visit-legend" role="group" aria-label="Leyenda de disponibilidad">
    <strong>Estado de la visita</strong>
    {(['available','unavailable','maintenance'] as const).map(status=><VisitStatus key={status} status={status}/>)}
  </div>
}
