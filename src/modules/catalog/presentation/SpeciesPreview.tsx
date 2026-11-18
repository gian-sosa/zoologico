import { useEffect, useId, useRef } from 'react'
import AnimalProfileContent from './AnimalProfileContent'
import type { EnclosureRecord, SpeciesRecord } from '../domain/index'
import VisitStatus from './VisitStatus'
import { visitState } from '../../../../shared/fauna.mjs'
import { enclosureNotice } from '../domain/index'

export default function SpeciesPreview({record, enclosures, verified, onClose}: {
  record: SpeciesRecord
  enclosures: EnclosureRecord[]
  verified: boolean
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  useEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      element?.close(); document.body.style.overflow = overflow
      queueMicrotask(() => {if (opener instanceof HTMLElement && opener.isConnected) opener.focus()})
    }
  }, [])
  return <dialog ref={dialog} className="fauna-dialog fauna-preview" aria-labelledby={title} onCancel={event => {event.preventDefault(); onClose()}}>
    <header className="fauna-dialog-header">
      <div><h2 id={title}>Previsualización de la ficha</h2><p className="fauna-hint">Incluye los cambios sin guardar. No publica ni modifica el catálogo.</p></div>
      <div className="fauna-actions"><button type="button" autoFocus onClick={onClose}>Volver al editor</button></div>
    </header>
    <AnimalProfileContent animal={record.profile} version={record.version} preview enclosureNumbers={enclosures.filter(e=>record.enclosureIds.includes(e.id)).map(e=>e.n).sort((a,b)=>a-b)}>
      <div className="mt-4"><VisitStatus status={visitState(record, enclosures, verified)}/>
        {record.publicNotice && <p className="mt-2">{record.publicNotice}</p>}
        <p className="mt-2 text-sm">{enclosureNotice(enclosures.filter(e => record.enclosureIds.includes(e.id)))}</p>
      </div>
    </AnimalProfileContent>
  </dialog>
}
