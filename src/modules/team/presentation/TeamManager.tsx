import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { deleteTeamMember, removeTeamPhoto, saveTeamMember, uploadTeamPhoto, useTeam } from '../application'
import type { TeamDraft, TeamMember } from '../domain'
import TeamPhoto from './TeamPhoto'
import './Team.css'

const emptyDraft = (): TeamDraft => ({ nombre: '', ocupacion: '', biografia: '', foto_path: '' })

export default function TeamManager({ onEditingChange }: { onEditingChange: (value: boolean) => void }) {
  const { members, loading, error, refresh } = useTeam()
  const [editing, setEditing] = useState<{ id: string; original: TeamMember | null } | null>(null)
  const [draft, setDraft] = useState<TeamDraft>(emptyDraft)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const inFlight = useRef(false)
  const nameInput = useRef<HTMLInputElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    onEditingChange(Boolean(editing) || busy)
    return () => onEditingChange(false)
  }, [editing, busy, onEditingChange])
  useEffect(() => { if (editing) nameInput.current?.focus() }, [editing])
  useEffect(() => {
    if (!editing && !busy && restoreFocus.current) {
      restoreFocus.current = false
      addButton.current?.focus()
    }
  }, [editing, busy])

  function edit(member: TeamMember | null) {
    setEditing({ id: member?.id ?? crypto.randomUUID(), original: member })
    setDraft(member ? { ...member } : emptyDraft())
    setFile(null)
    setActionError('')
    setNotice('')
  }

  function closeEditor() {
    restoreFocus.current = true
    setEditing(null)
    setFile(null)
  }

  async function cancel() {
    if (inFlight.current || !window.confirm('¿Descartar los cambios de este perfil?')) return
    inFlight.current = true
    setBusy(true)
    if (draft.foto_path && draft.foto_path !== editing?.original?.foto_path) {
      // RLS impide borrar una imagen que un guardado de resultado incierto
      // haya dejado referenciada por un perfil.
      await removeTeamPhoto(draft.foto_path)
    }
    closeEditor()
    refresh()
    inFlight.current = false
    setBusy(false)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!editing || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      let next = { ...draft }
      if (file) {
        const path = await uploadTeamPhoto(file)
        if (draft.foto_path && draft.foto_path !== editing.original?.foto_path) {
          await removeTeamPhoto(draft.foto_path)
        }
        next = { ...next, foto_path: path }
        setDraft(next)
        setFile(null)
      }
      await saveTeamMember(editing.id, next, Boolean(editing.original))
      const previous = editing.original?.foto_path
      const cleaned = !previous || previous === next.foto_path || await removeTeamPhoto(previous)
      setNotice(cleaned ? 'Perfil guardado. Ya está disponible en Nosotros.' : 'Perfil guardado. No se pudo retirar la foto anterior del almacenamiento.')
      closeEditor()
      refresh()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo guardar el perfil. Vuelve a intentarlo.')
    } finally { inFlight.current = false; setBusy(false) }
  }

  async function remove(member: TeamMember) {
    if (inFlight.current || !window.confirm(`¿Eliminar el perfil de ${member.nombre} de Nosotros?`)) return
    inFlight.current = true
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await deleteTeamMember(member.id)
      const cleaned = await removeTeamPhoto(member.foto_path)
      setNotice(cleaned ? 'Perfil eliminado.' : 'Perfil eliminado. No se pudo retirar su foto del almacenamiento.')
      refresh()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo eliminar el perfil.')
    } finally { inFlight.current = false; setBusy(false) }
  }

  return (
    <section className="team-manager" aria-label="Gestión de Nosotros" aria-busy={busy || loading}>
      <div className="team-manager-header">
        <div><h2>Nosotros · Equipo del zoológico</h2><p>Agrega y actualiza los perfiles que aparecen en la página Nosotros.</p></div>
        <button ref={addButton} type="button" className="team-primary" disabled={busy || Boolean(editing)} onClick={() => edit(null)}>Agregar trabajador</button>
      </div>
      {notice && <p role="status" className="team-notice">{notice}</p>}
      {actionError && <p role="alert" className="team-error">{actionError}</p>}
      {editing && (
        <form className="team-editor" onSubmit={save}>
          <h3>{editing.original ? 'Editar trabajador' : 'Nuevo trabajador'}</h3>
          <div><label htmlFor="team-name">Nombre</label><input ref={nameInput} id="team-name" required maxLength={150} value={draft.nombre} disabled={busy} onChange={event => setDraft({ ...draft, nombre: event.target.value })} /></div>
          <div><label htmlFor="team-role">Ocupación</label><input id="team-role" required maxLength={150} value={draft.ocupacion} disabled={busy} onChange={event => setDraft({ ...draft, ocupacion: event.target.value })} /></div>
          <div className="team-field-wide"><label htmlFor="team-bio">Breve biografía</label><textarea id="team-bio" required maxLength={2000} value={draft.biografia} disabled={busy} aria-describedby="team-bio-help" onChange={event => setDraft({ ...draft, biografia: event.target.value })} /><p id="team-bio-help">Hasta 2000 caracteres.</p></div>
          <div className="team-field-wide">
            <label htmlFor="team-photo">Fotografía</label>
            <input key={`${editing.id}-${draft.foto_path}`} id="team-photo" type="file" required={!draft.foto_path} disabled={busy} accept="image/jpeg,image/png,image/webp" aria-describedby="team-photo-help" onChange={event => setFile(event.target.files?.[0] ?? null)} />
            <p id="team-photo-help">JPG, PNG o WebP, hasta 10 MB. La foto se optimiza al guardar.</p>
            {draft.foto_path && <TeamPhoto key={draft.foto_path} path={draft.foto_path} name={draft.nombre} />}
          </div>
          <div className="team-actions">
            <button type="submit" className="team-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar perfil'}</button>
            <button type="button" disabled={busy} onClick={() => void cancel()}>Cancelar</button>
          </div>
        </form>
      )}
      {loading ? <p role="status">Cargando trabajadores…</p> : error ? (
        <div><p role="alert" className="team-error">{error}</p><button type="button" disabled={busy} onClick={refresh}>Volver a intentar</button></div>
      ) : members.length === 0 ? <p>Aún no hay trabajadores registrados. Agrega el primer perfil para publicarlo en Nosotros.</p> : (
        <ul className="team-admin-list">
          {members.map(member => (
            <li key={member.id}>
              <TeamPhoto key={member.foto_path} path={member.foto_path} name={member.nombre} />
              <div className="team-admin-details"><h3>{member.nombre}</h3><p>{member.ocupacion}</p></div>
              <div className="team-actions">
                <button type="button" disabled={busy || Boolean(editing)} aria-label={`Editar a ${member.nombre}`} onClick={() => edit(member)}>Editar</button>
                <button type="button" disabled={busy || Boolean(editing)} aria-label={`Eliminar a ${member.nombre}`} onClick={() => void remove(member)}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
