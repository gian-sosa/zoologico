import { useState } from 'react'
import type { FunFact } from '../features/animals/animals.data'
import { ArrowRightIcon } from './icons'

export default function FlipFact({ fact }: { fact: FunFact }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="animal-fact w-full self-start">
      <span className="animal-fact-title">{fact.title}<ArrowRightIcon className={`size-5 shrink-0 ${expanded ? '-rotate-90' : 'rotate-90'}`} /></span>
      {expanded ? <span className="animal-fact-detail">{fact.detail}</span> : <span className="animal-fact-hint">Toca para descubrir</span>}
    </button>
  )
}
