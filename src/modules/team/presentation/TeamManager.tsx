import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { team, useTeam } from '../application/useTeam'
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
  const [search, setSearch] = useState('')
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
    await team.discard(draft, editing?.original ?? null)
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
      const cleaned = await team.save(editing.id, editing.original, draft, file, uploaded => {
        setDraft(uploaded)
        setFile(null)
      })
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
      const cleaned = await team.remove(member)
      setNotice(cleaned ? 'Perfil eliminado.' : 'Perfil eliminado. No se pudo retirar su foto del almacenamiento.')
      refresh()
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo eliminar el perfil.')
    } finally { inFlight.current = false; setBusy(false) }
  }

  const normalizedSearch = search.trim().toLowerCase()
  const filteredMembers = normalizedSearch
    ? members.filter(m => `${m.nombre} ${m.ocupacion}`.toLowerCase().includes(normalizedSearch))
    : members

  return (
    <section className="mt-8 space-y-6" aria-label="Gestión de Nosotros" aria-busy={busy || loading}>
      {/* CABECERA */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Página Pública
              </span>
              {!loading && !error && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                  {members.length} {members.length === 1 ? 'integrante' : 'integrantes'}
                </span>
              )}
            </div>
            <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">
              Nosotros · Equipo del zoológico
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Agrega y actualiza los perfiles que aparecen en la página Nosotros.
            </p>
          </div>

          <button
            ref={addButton}
            type="button"
            disabled={busy || Boolean(editing)}
            onClick={() => edit(null)}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z"/></svg>
            <span>Agregar trabajador</span>
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900">
          {notice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-medium text-red-800">
          {actionError}
        </p>
      )}

      {/* FORMULARIO DE EDICIÓN / CREACIÓN */}
      {editing && (
        <form onSubmit={save} className="overflow-hidden rounded-3xl border border-emerald-200/80 bg-card shadow-sm">
          <div className="flex items-center gap-3.5 border-b border-emerald-100 bg-emerald-50/70 px-6 py-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white shadow-xs" aria-hidden="true">
              <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z"/></svg>
            </span>
            <div>
              <h3 className="font-heading text-lg font-bold text-emerald-950">
                {editing.original ? 'Editar trabajador' : 'Nuevo trabajador'}
              </h3>
              <p className="text-xs text-emerald-800/80">
                Completa los datos públicos y adjunta una fotografía nítida.
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="team-name" className="block text-sm font-semibold text-foreground">Nombre</label>
                <input
                  ref={nameInput}
                  id="team-name"
                  required
                  maxLength={150}
                  value={draft.nombre}
                  disabled={busy}
                  onChange={event => setDraft({ ...draft, nombre: event.target.value })}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="team-role" className="block text-sm font-semibold text-foreground">Ocupación</label>
                <input
                  id="team-role"
                  required
                  maxLength={150}
                  value={draft.ocupacion}
                  disabled={busy}
                  onChange={event => setDraft({ ...draft, ocupacion: event.target.value })}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="team-bio" className="block text-sm font-semibold text-foreground">Breve biografía</label>
                <span className="text-xs text-muted-foreground tabular-nums">{draft.biografia.length}/2000</span>
              </div>
              <textarea
                id="team-bio"
                required
                maxLength={2000}
                rows={4}
                value={draft.biografia}
                disabled={busy}
                aria-describedby="team-bio-help"
                onChange={event => setDraft({ ...draft, biografia: event.target.value })}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />
              <p id="team-bio-help" className="text-xs text-muted-foreground">Hasta 2000 caracteres.</p>
            </div>

            <div className="rounded-2xl border border-dashed border-border bg-background/60 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {draft.foto_path && (
                  <div className="size-20 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted [&_.team-photo]:size-full [&_.team-photo]:object-cover">
                    <TeamPhoto key={draft.foto_path} path={draft.foto_path} name={draft.nombre} />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <label htmlFor="team-photo" className="block text-sm font-semibold text-foreground">Fotografía</label>
                  <input
                    key={`${editing.id}-${draft.foto_path}`}
                    id="team-photo"
                    type="file"
                    required={!draft.foto_path}
                    disabled={busy}
                    accept="image/jpeg,image/png,image/webp"
                    aria-describedby="team-photo-help"
                    onChange={event => setFile(event.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-xl file:border file:border-border file:bg-card file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-foreground hover:file:bg-muted"
                  />
                  <p id="team-photo-help" className="text-xs text-muted-foreground">JPG, PNG o WebP, hasta 10 MB. La foto se optimiza al guardar.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                <span>{busy ? 'Guardando…' : 'Guardar perfil'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void cancel()}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}

      {/* LISTADO DE INTEGRANTES */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5">
        {loading ? (
          <p role="status" className="py-8 text-center text-sm text-muted-foreground">Cargando trabajadores…</p>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center space-y-3">
            <p role="alert" className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              disabled={busy}
              onClick={refresh}
              className="inline-flex min-h-10 items-center rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              Volver a intentar
            </button>
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-background/50 p-8 text-center">
            <p className="text-sm font-medium text-foreground">Aún no hay trabajadores registrados.</p>
            <p className="mt-1 text-xs text-muted-foreground">Agrega el primer perfil para publicarlo en Nosotros.</p>
          </div>
        ) : (
          <>
            {members.length > 3 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar por nombre u ocupación…"
                  aria-label="Buscar integrante"
                  className="min-h-10 w-full max-w-sm rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {filteredMembers.length} de {members.length} perfiles
                </p>
              </div>
            )}

            <ul className="grid gap-4 md:grid-cols-2">
              {filteredMembers.map(member => (
                <li
                  key={member.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-background/60 p-5 transition-colors hover:border-primary/30 hover:bg-background"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted shadow-2xs [&_.team-photo]:size-full [&_.team-photo]:object-cover [&_.team-photo--missing]:grid [&_.team-photo--missing]:place-items-center [&_.team-photo--missing_span]:hidden [&_.team-photo--missing_svg]:m-0 [&_.team-photo--missing_svg]:size-6">
                      <TeamPhoto key={member.foto_path} path={member.foto_path} name={member.nombre} />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="font-heading text-base font-bold text-foreground truncate">{member.nombre}</h3>
                      <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {member.ocupacion}
                      </span>
                      {member.biografia && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {member.biografia}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      disabled={busy || Boolean(editing)}
                      aria-label={`Editar a ${member.nombre}`}
                      onClick={() => edit(member)}
                      className="inline-flex min-h-9 items-center rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={busy || Boolean(editing)}
                      aria-label={`Eliminar a ${member.nombre}`}
                      onClick={() => void remove(member)}
                      className="inline-flex min-h-9 items-center rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
