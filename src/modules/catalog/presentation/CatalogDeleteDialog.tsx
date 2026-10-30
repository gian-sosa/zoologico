import { useEffect, useId, useRef, useState } from 'react'
import type { EnclosureRecord, SpeciesRecord } from '../domain/index'

export default function CatalogDeleteDialog({record, busy, error, onCancel, onDelete}: {
  record: SpeciesRecord | EnclosureRecord
  busy: boolean
  error: string
  onCancel: () => void
  onDelete: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmation, setConfirmation] = useState('')
  const id = useId()
  const key = 'slug' in record ? record.slug : record.id
  useEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element?.showModal()
    return () => {
      element?.close()
      queueMicrotask(() => {if (opener instanceof HTMLElement && opener.isConnected) opener.focus()})
    }
  }, [])
  return <dialog ref={dialog} className="fauna-dialog fauna-delete" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event => {event.preventDefault(); if (!busy) onCancel()}}>
    <h2 id={`${id}-title`}>Eliminar {'slug' in record ? record.profile.name : `recinto ${record.n}`}</h2>
    <p id={`${id}-description`} className="fauna-hint mt-3">Esta acción no se puede deshacer desde el panel. Para retirar una ficha temporalmente, puedes archivarla. Los recintos con especies asignadas no se pueden eliminar.</p>
    {error && <p role="alert" className="fauna-error">{error}</p>}
    <form onSubmit={event => {event.preventDefault(); if (!busy && confirmation === key) onDelete()}}>
      <label className="fauna-field mt-4" htmlFor={`${id}-confirmation`}><span>Escribe {key} para confirmar</span></label>
      <input className="fauna-confirm-input" id={`${id}-confirmation`} autoFocus autoComplete="off" value={confirmation} disabled={busy} onChange={event => setConfirmation(event.target.value)} />
      <div className="fauna-actions mt-4">
        <button type="submit" disabled={busy || confirmation !== key}>{busy ? 'Eliminando…' : 'Eliminar definitivamente'}</button>
        <button type="button" disabled={busy} onClick={onCancel}>Cancelar eliminación</button>
      </div>
    </form>
  </dialog>
}
