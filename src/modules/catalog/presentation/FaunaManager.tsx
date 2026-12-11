import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { catalogRequest, saveCatalogChange } from '../application/index'
import { seedCatalog } from '../domain/index'
import type { Catalog, EnclosureRecord, SpeciesRecord } from '../domain/index'
import SpeciesEditor from './SpeciesEditor'
import { newSpecies } from '../domain/index'
import EnclosureEditor from './EnclosureEditor'
import CatalogDeleteDialog from './CatalogDeleteDialog'
import VisitStatus from './VisitStatus'
import { visitState } from '../../../../shared/fauna.mjs'
import '../../../features/catalog/catalog.css'

const publications = {published:'Publicada', draft:'Borrador', archived:'Archivada'}
export default function FaunaManager({onEditingChange}: {onEditingChange: (value: boolean) => void}) {
  const [data, setData] = useState<Catalog>({species:[], enclosures:[]})
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [unconfigured, setUnconfigured] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [view, setView] = useState<'species'|'enclosures'>('species')
  const [query, setQuery] = useState('')
  const [species, setSpecies] = useState<SpeciesRecord|null>(null)
  const [enclosure, setEnclosure] = useState<EnclosureRecord|null>(null)
  const [deletion, setDeletion] = useState<SpeciesRecord|EnclosureRecord|null>(null)
  const [busy, setBusy] = useState(false)
  const [editorBlocked, setEditorBlocked] = useState(false)
  const mutation = useRef(false)
  const requestId = useRef(0)
  const databaseSeen = useRef(false)
  const feedback = useRef<HTMLParagraphElement>(null)
  const invalidateRequests = useCallback(() => {requestId.current++}, [])

  const load = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true); setError(''); setNotice('')
    try {
      const next = await catalogRequest('GET', undefined, true)
      if (current !== requestId.current) return
      databaseSeen.current = true
      setData(next); setReady(true); setUnconfigured(false)
    } catch (cause) {
      if (current !== requestId.current) return
      const failure = cause as Error & {code?: string}
      const missing = failure.code === 'CATALOG_NOT_READY' && !databaseSeen.current
      setReady(false); setUnconfigured(missing); setError(failure.message)
      // Solo ofrecer el catálogo original si el servidor confirma que el CMS no está instalado.
      // Un fallo de red/permisos no equivale a una migración pendiente.
      if (missing) setData(seedCatalog)
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {if (active) void load()})
    return () => {active = false; invalidateRequests()}
  }, [load, invalidateRequests])
  useEffect(() => {onEditingChange(editorBlocked || busy || !!deletion)}, [editorBlocked, busy, deletion, onEditingChange])
  useEffect(() => () => onEditingChange(false), [onEditingChange])
  useEffect(() => {if (notice) feedback.current?.focus()}, [notice])

  async function save(action: string, record: SpeciesRecord|EnclosureRecord) {
    if (!ready) throw new Error('El catálogo aún no está habilitado.')
    if (mutation.current) throw new Error('Hay otra operación en curso. Espera su confirmación.')
    mutation.current = true
    try {
      const next = await saveCatalogChange({action, record, version:record.version})
      setData(next); setSpecies(null); setEnclosure(null); setEditorBlocked(false)
      setNotice('Cambios guardados. El mapa y las fichas usan la información actualizada.')
    } finally {mutation.current = false}
  }

  async function remove() {
    if (!deletion || mutation.current || !ready) return
    mutation.current = true; setBusy(true); setError('')
    try {
      const next = await saveCatalogChange({action:'slug' in deletion ? 'species-delete' : 'enclosure-delete', record:deletion, version:deletion.version})
      setData(next); setDeletion(null); setNotice('Registro eliminado.')
    } catch (cause) {setError((cause as Error).message)}
    finally {mutation.current = false; setBusy(false)}
  }

  const [statusFilter, setStatusFilter] = useState<'all'|'published'|'draft'|'maintenance'|'open'|'unmapped'>('all')

  function selectView(next: 'species'|'enclosures') {setView(next); setQuery(''); setStatusFilter('all'); setNotice(''); setError('')}
  function confirmDelete(record: SpeciesRecord|EnclosureRecord) {setError(''); setNotice(''); setDeletion(record)}
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const needle = normalize(query.trim())
  const firstEnclosure = (ids: string[]) => Math.min(...data.enclosures.filter(e => ids.includes(e.id)).map(e => e.n))
  const filteredSpecies = data.species.filter(s => {
    const matchesSearch = normalize(`${s.profile.name} ${s.profile.scientificName} ${s.slug} ${data.enclosures.filter(e => s.enclosureIds.includes(e.id)).map(e => e.n).join(' ')}`).includes(needle)
    if (!matchesSearch) return false
    if (statusFilter === 'published') return s.publication === 'published'
    if (statusFilter === 'draft') return s.publication !== 'published'
    if (statusFilter === 'maintenance') return visitState(s, data.enclosures, ready) !== 'available'
    return true
  }).sort((a, b) => {
    const firstA = firstEnclosure(a.enclosureIds)
    const firstB = firstEnclosure(b.enclosureIds)
    return firstA === firstB ? 0 : firstA < firstB ? -1 : 1
  })
  const filteredEnclosures = data.enclosures.filter(e => {
    const matchesSearch = normalize(`${e.n} ${e.name}`).includes(needle)
    if (!matchesSearch) return false
    if (statusFilter === 'open') return e.status === 'open'
    if (statusFilter === 'maintenance') return e.status === 'maintenance'
    if (statusFilter === 'unmapped') return !e.position
    return true
  }).sort((a, b) => a.n - b.n)
  const resultCount = view === 'species' ? filteredSpecies.length : filteredEnclosures.length

  const publishedCount = data.species.filter(s => s.publication === 'published').length
  const openEnclosuresCount = data.enclosures.filter(e => e.status === 'open').length
  const maintenanceEnclosuresCount = data.enclosures.length - openEnclosuresCount

  const publicationTone: Record<SpeciesRecord['publication'], string> = {
    published: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    draft: 'border-amber-200 bg-amber-50 text-amber-800',
    archived: 'border-border bg-muted text-muted-foreground',
  }

  return <section className="fauna-editor mt-8 space-y-6" aria-label="Gestión de fauna y recintos">
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Fauna y recintos</h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">Edita las fichas educativas, sus recursos y cuestionarios. Los recintos controlan los números del mapa y los cierres por mantenimiento.</p>
        </div>
        {(ready || unconfigured) && !species && !enclosure && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!ready || busy || loading}
              onClick={() => {
                setNotice(''); setError('')
                if (view === 'species') setSpecies(newSpecies())
                else setEnclosure({id:crypto.randomUUID(), n:Math.max(0, ...data.enclosures.map(e => e.n)) + 1, name:'', position:null, status:'open', publicNotice:'', version:0})
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z"/></svg>
              <span>{view === 'species' ? 'Nueva ficha' : 'Nuevo recinto'}</span>
            </button>
            <button
              type="button"
              disabled={loading || busy}
              onClick={() => void load()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className={`size-4 shrink-0 ${loading ? 'animate-spin' : ''}`} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" transform="scale(0.83) translate(1 1)"/></svg>
              <span>Actualizar catálogo</span>
            </button>
          </div>
        )}
      </div>

      {(ready || unconfigured) && !species && !enclosure && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">Total fichas</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{data.species.length}</p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">Publicadas</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">{publishedCount}</p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">Recintos abiertos</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{openEnclosuresCount}</p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-background/60 px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">En mantenimiento</p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${maintenanceEnclosuresCount > 0 ? 'text-amber-700' : 'text-muted-foreground'}`}>{maintenanceEnclosuresCount}</p>
          </div>
        </div>
      )}
    </div>

    {loading && (
      <p role="status" className="rounded-2xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">Cargando catálogo administrativo…</p>
    )}
    {error && !deletion && (
      <p role="alert" className="fauna-error rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800">{error}</p>
    )}
    {notice && (
      <p ref={feedback} tabIndex={-1} role="status" className="fauna-feedback rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-900">{notice}</p>
    )}
    {unconfigured && !loading && (
      <p className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">El gestor todavía no está habilitado en Supabase. Las fichas originales se muestran solo como referencia; no se guardarán cambios hasta aplicar las migraciones del CMS.</p>
    )}
    {!ready && !unconfigured && !loading && (
      <div className="fauna-actions"><button type="button" onClick={() => void load()}>Reintentar carga del catálogo</button></div>
    )}

    {species ? <SpeciesEditor key={species.slug || 'new'} initial={species} enclosures={data.enclosures} ready={ready} onSave={r => save('species-save', r)} onCancel={() => setSpecies(null)} onEditing={setEditorBlocked}/>
      : enclosure ? <EnclosureEditor key={enclosure.id} initial={enclosure} onSave={r => save('enclosure-save', r)} onCancel={() => setEnclosure(null)} onEditing={setEditorBlocked}/>
      : (ready || unconfigured) && <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex rounded-2xl bg-muted p-1 self-start" role="group" aria-label="Tipo de registro">
            <button
              type="button"
              disabled={busy || loading}
              aria-pressed={view === 'species'}
              onClick={() => selectView('species')}
              className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition-all disabled:opacity-50 ${view === 'species' ? 'bg-primary text-on-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >Fichas ({data.species.length})</button>
            <button
              type="button"
              disabled={busy || loading}
              aria-pressed={view === 'enclosures'}
              onClick={() => selectView('enclosures')}
              className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition-all disabled:opacity-50 ${view === 'enclosures' ? 'bg-primary text-on-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >Recintos ({data.enclosures.length})</button>
          </div>

          <div className="relative w-full md:max-w-sm">
            <label htmlFor="fauna-search-input" className="sr-only">Buscar en {view === 'species' ? 'fichas' : 'recintos'}</label>
            <svg className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path strokeLinecap="round" d="m13.5 13.5 3 3"/></svg>
            <input
              id="fauna-search-input"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={view === 'species' ? 'Buscar especie, nombre científico o recinto…' : 'Buscar recinto por número o nombre…'}
              className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"/></svg>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtros rápidos">
            {(view === 'species'
              ? [
                  { id: 'all', label: 'Todas' },
                  { id: 'published', label: 'Publicadas' },
                  { id: 'draft', label: 'Borradores / Archivadas' },
                  { id: 'maintenance', label: 'Con restricción de visita' },
                ]
              : [
                  { id: 'all', label: 'Todos' },
                  { id: 'open', label: 'Abiertos' },
                  { id: 'maintenance', label: 'En mantenimiento' },
                  { id: 'unmapped', label: 'Sin punto en mapa' },
                ]
            ).map(chip => (
              <button
                key={chip.id}
                type="button"
                aria-pressed={statusFilter === chip.id}
                onClick={() => setStatusFilter(chip.id as typeof statusFilter)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${statusFilter === chip.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <p className="text-xs font-medium text-muted-foreground" role="status">
            {resultCount} {view === 'species' ? (resultCount === 1 ? 'ficha' : 'fichas') : (resultCount === 1 ? 'recinto' : 'recintos')} en esta vista.
          </p>
        </div>

        <ul className="grid gap-3">
          {view === 'species' ? filteredSpecies.map(s => {
            const enclosureNumbers = data.enclosures.filter(e => s.enclosureIds.includes(e.id)).map(e => e.n).sort((a, b) => a - b)
            return (
              <li key={s.slug} className="group flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/70 p-4 transition-colors hover:border-primary/40 hover:bg-background sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex shrink-0 flex-col items-center gap-1.5">
                    {s.profile.heroImage ? (
                      <img
                        src={s.profile.heroImage}
                        alt=""
                        loading="lazy"
                        className="size-14 rounded-xl border border-border object-cover bg-muted"
                      />
                    ) : (
                      <div className="grid size-14 place-items-center rounded-xl border border-border bg-muted text-sm font-bold text-primary tabular-nums">
                        {enclosureNumbers.length ? `#${enclosureNumbers[0]}` : '—'}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
                        {enclosureNumbers.length ? `Recinto ${enclosureNumbers.join(', ')}` : 'Sin recinto'}
                      </span>
                      <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${publicationTone[s.publication]}`}>
                        {publications[s.publication]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="font-heading text-lg font-semibold text-foreground">{s.profile.name}</h3>
                      {s.profile.scientificName && (
                        <span className="text-xs italic text-muted-foreground">{s.profile.scientificName}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <VisitStatus status={visitState(s, data.enclosures, ready)} />
                      <span>· {s.profile.quiz.length} {s.profile.quiz.length === 1 ? 'pregunta' : 'preguntas'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                  {s.publication === 'published' && (
                    <Link
                      to={`/fauna/${s.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver ${s.profile.name} (nueva pestaña)`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                      <span>Ver</span>
                      <svg className="size-3.5 text-muted-foreground" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M11 4h5v5m0-5L9 11m-3-5H4.5A1.5 1.5 0 0 0 3 7.5v8A1.5 1.5 0 0 0 4.5 17h8a1.5 1.5 0 0 0 1.5-1.5V14"/></svg>
                    </Link>
                  )}
                  <button
                    type="button"
                    aria-label={`Editar ${s.profile.name}`}
                    disabled={busy || loading}
                    onClick={() => {setSpecies(s); setNotice(''); setError('')}}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                  >
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${s.profile.name}`}
                    disabled={!ready || busy || loading}
                    onClick={() => confirmDelete(s)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    <span>Eliminar</span>
                  </button>
                </div>
              </li>
            )
          }) : filteredEnclosures.map(e => {
            const assignedSpecies = data.species.filter(s => s.enclosureIds.includes(e.id)).map(s => s.profile.name)
            return (
              <li key={e.id} className="group flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/70 p-4 transition-colors hover:border-primary/40 hover:bg-background sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className={`grid size-12 shrink-0 place-items-center rounded-2xl border text-base font-bold tabular-nums ${e.status === 'open' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                    {e.n}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-lg font-semibold text-foreground">{e.name || `Recinto ${e.n}`}</h3>
                      <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs font-semibold ${e.status === 'open' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                        <span className={`size-1.5 rounded-full ${e.status === 'open' ? 'bg-emerald-600' : 'bg-red-600'}`} aria-hidden="true" />
                        {e.status === 'open' ? 'Abierto' : 'En mantenimiento'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{e.position ? `Mapa: X ${e.position[0]}, Y ${e.position[1]}` : 'Sin punto en el mapa'}</span>
                      <span>· {assignedSpecies.length ? `Especies: ${assignedSpecies.join(', ')}` : 'Sin especies asignadas'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    aria-label={`Editar recinto ${e.n}`}
                    disabled={!ready || busy || loading}
                    onClick={() => {setEnclosure(e); setNotice(''); setError('')}}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                  >
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar recinto ${e.n}`}
                    disabled={!ready || busy || loading}
                    onClick={() => confirmDelete(e)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    <span>Eliminar</span>
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
        {!resultCount && (
          <div className="rounded-2xl border border-dashed border-border bg-background/50 p-8 text-center">
            <p className="text-sm font-medium text-foreground">{query || statusFilter !== 'all' ? 'No encontramos registros con ese filtro.' : 'Todavía no hay registros. Crea el primero o aplica la importación inicial de las fichas existentes.'}</p>
            {(query || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {setQuery(''); setStatusFilter('all')}}
                className="mt-3 inline-flex items-center rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-primary hover:bg-muted"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </div>}
    {deletion && <CatalogDeleteDialog key={'slug' in deletion ? deletion.slug : deletion.id} record={deletion} busy={busy} error={error} onDelete={() => void remove()} onCancel={() => {setDeletion(null); setError('')}}/>}
  </section>
}
