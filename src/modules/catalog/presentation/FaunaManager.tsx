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

  function selectView(next: 'species'|'enclosures') {setView(next); setQuery(''); setNotice(''); setError('')}
  function confirmDelete(record: SpeciesRecord|EnclosureRecord) {setError(''); setNotice(''); setDeletion(record)}
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const needle = normalize(query.trim())
  const firstEnclosure = (ids: string[]) => Math.min(...data.enclosures.filter(e => ids.includes(e.id)).map(e => e.n))
  const filteredSpecies = data.species.filter(s => normalize(`${s.profile.name} ${s.slug} ${data.enclosures.filter(e => s.enclosureIds.includes(e.id)).map(e => e.n).join(' ')}`).includes(needle)).sort((a, b) => {
    const firstA = firstEnclosure(a.enclosureIds)
    const firstB = firstEnclosure(b.enclosureIds)
    return firstA === firstB ? 0 : firstA < firstB ? -1 : 1
  })
  const filteredEnclosures = data.enclosures.filter(e => normalize(`${e.n} ${e.name}`).includes(needle)).sort((a, b) => a.n - b.n)
  const resultCount = view === 'species' ? filteredSpecies.length : filteredEnclosures.length

  return <section className="fauna-editor" aria-label="Gestión de fauna y recintos">
    <h2 className="font-heading text-2xl font-semibold">Fauna y recintos</h2>
    <p className="fauna-hint mt-2">Edita las fichas educativas, sus recursos y cuestionarios. Los recintos controlan los números del mapa y los cierres por mantenimiento.</p>
    {loading && <p role="status" className="mt-4">Cargando catálogo administrativo…</p>}
    {error && !deletion && <p role="alert" className="fauna-error">{error}</p>}
    {notice && <p ref={feedback} tabIndex={-1} role="status" className="fauna-feedback mt-4">{notice}</p>}
    {unconfigured && !loading && <p className="fauna-hint">El gestor todavía no está habilitado en Supabase. Las fichas originales se muestran solo como referencia; no se guardarán cambios hasta aplicar las migraciones del CMS.</p>}
    {!ready && !unconfigured && !loading && <div className="fauna-actions mt-4"><button type="button" onClick={() => void load()}>Reintentar carga del catálogo</button></div>}
    {species ? <SpeciesEditor key={species.slug || 'new'} initial={species} enclosures={data.enclosures} ready={ready} onSave={r => save('species-save', r)} onCancel={() => setSpecies(null)} onEditing={setEditorBlocked}/>
      : enclosure ? <EnclosureEditor key={enclosure.id} initial={enclosure} onSave={r => save('enclosure-save', r)} onCancel={() => setEnclosure(null)} onEditing={setEditorBlocked}/>
      : (ready || unconfigured) && <>
        <div className="fauna-toolbar">
          <div className="fauna-actions" role="group" aria-label="Tipo de registro">
            <button type="button" disabled={busy || loading} aria-pressed={view === 'species'} onClick={() => selectView('species')}>Fichas ({data.species.length})</button>
            <button type="button" disabled={busy || loading} aria-pressed={view === 'enclosures'} onClick={() => selectView('enclosures')}>Recintos ({data.enclosures.length})</button>
          </div>
          <div className="fauna-actions">
            <button type="button" disabled={!ready || busy || loading} onClick={() => {
              setNotice(''); setError('')
              if (view === 'species') setSpecies(newSpecies())
              else setEnclosure({id:crypto.randomUUID(), n:Math.max(0, ...data.enclosures.map(e => e.n)) + 1, name:'', position:null, status:'open', publicNotice:'', version:0})
            }}>{view === 'species' ? 'Nueva ficha' : 'Nuevo recinto'}</button>
            <button type="button" disabled={loading || busy} onClick={() => void load()}>Actualizar catálogo</button>
          </div>
        </div>
        <label className="fauna-field mb-4"><span>Buscar en {view === 'species' ? 'fichas' : 'recintos'}</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Nombre o número de recinto"/></label>
        <p className="fauna-hint" role="status">{resultCount} {view === 'species' ? 'fichas' : 'recintos'} en esta vista.</p>
        <ul className="fauna-list">
          {view === 'species' ? filteredSpecies.map(s => <li key={s.slug}>
            <div><p className="mb-1 text-sm text-muted-foreground">Recintos <strong className="text-lg font-semibold text-primary tabular-nums">{data.enclosures.filter(e => s.enclosureIds.includes(e.id)).map(e => e.n).sort((a, b) => a - b).join(', ') || 'sin asignar'}</strong></p><h3 className="font-heading text-xl font-semibold">{s.profile.name}</h3><p className="fauna-hint">{publications[s.publication]} · {s.profile.quiz.length} preguntas</p><VisitStatus status={visitState(s, data.enclosures, ready)}/></div>
            <div className="fauna-actions">
              {s.publication === 'published' && <Link to={`/fauna/${s.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${s.profile.name} (nueva pestaña)`}>Ver</Link>}
              <button type="button" aria-label={`Editar ${s.profile.name}`} disabled={busy || loading} onClick={() => {setSpecies(s); setNotice(''); setError('')}}>Editar</button>
              <button type="button" aria-label={`Eliminar ${s.profile.name}`} disabled={!ready || busy || loading} onClick={() => confirmDelete(s)}>Eliminar</button>
            </div>
          </li>) : filteredEnclosures.map(e => <li key={e.id}>
            <div><h3 className="font-heading text-xl font-semibold">{e.n}. {e.name}</h3><p className="fauna-hint">{e.status === 'open' ? 'Abierto' : 'En mantenimiento'} · {e.position ? `X ${e.position[0]}, Y ${e.position[1]}` : 'Sin punto en el mapa'}</p></div>
            <div className="fauna-actions"><button type="button" aria-label={`Editar recinto ${e.n}`} disabled={!ready || busy || loading} onClick={() => {setEnclosure(e); setNotice(''); setError('')}}>Editar</button><button type="button" aria-label={`Eliminar recinto ${e.n}`} disabled={!ready || busy || loading} onClick={() => confirmDelete(e)}>Eliminar</button></div>
          </li>)}
        </ul>
        {!resultCount && <p className="mt-4">{query ? 'No encontramos registros con esa búsqueda.' : 'Todavía no hay registros. Crea el primero o aplica la importación inicial de las fichas existentes.'}</p>}
      </>}
    {deletion && <CatalogDeleteDialog key={'slug' in deletion ? deletion.slug : deletion.id} record={deletion} busy={busy} error={error} onDelete={() => void remove()} onCancel={() => {setDeletion(null); setError('')}}/>}
  </section>
}
