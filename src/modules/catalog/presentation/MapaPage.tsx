import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPinIcon, PawIcon, XIcon } from '../../../components/icons.tsx'
import { matchesMapAnimal } from '../domain/index'
import type { MapAnimal, VisitState } from '../domain/index'
import { useCatalog } from '../application/index'
import { buildCatalogMap } from '../domain/index'
import { VisitLegend } from './VisitStatus'
import { VISIT_STATES } from '../../../../shared/fauna.mjs'
import IllustratedMap from './IllustratedMap'
import type { IllustratedMapHandle } from './IllustratedMap'
import { ILLUSTRATED_MAP, illustratedMapPoint } from './illustrated-map'
import '../../../features/catalog/catalog.css'
import '../../../styles/discovery-pages.css'
import './MapaPage.css'
import useScrollReveal from '../../../shared/useScrollReveal'

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const PAGE_SIZE = 24

const VISIT_LABELS: Record<VisitState, string> = {
  available: 'Disponible',
  unavailable: 'En cuarentena',
  maintenance: 'Mantenimiento',
  unknown: 'Por confirmar',
}

export default function MapaPage() {
  const [searchParams] = useSearchParams()
  const enclosureFilter = searchParams.get('recinto') ?? ''
  return <MapaContent key={enclosureFilter} enclosureFilter={enclosureFilter} />
}

function MapaContent({ enclosureFilter }: { enclosureFilter: string }) {
  const revealRef = useScrollReveal()
  const catalog=useCatalog()
  const { animals: mapAnimals, enclosures } = useMemo(() => {
    const map = buildCatalogMap(catalog.data, catalog.source === 'database' || catalog.source === 'seed')
    const provisionalImages = new Set(catalog.data.species.filter(({ profile }) => profile.imageIsPlaceholder).map(({ slug }) => slug))
    return {
      ...map,
      animals: map.animals.map((animal) => provisionalImages.has(animal.id) ? { ...animal, image: '' } : animal),
    }
  }, [catalog.data, catalog.source])
  const [zoom, setZoom] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [query, setSearch] = useState(enclosureFilter)
  const [page, setPage] = useState(1)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  function setQuery(value: string) {
    setSearch(value)
    setPage(1)
  }
  const [selected, setSelected] = useState<number[]>([])
  const dialogRef = useRef<HTMLDialogElement>(null)
  const mapRef = useRef<IllustratedMapHandle>(null)
  const expandedMapRef = useRef<IllustratedMapHandle>(null)
  const sortedAnimals = useMemo(() => mapAnimals.map(animal => ({
    animal,
    firstEnclosure: Math.min(...animal.enclosures.map(({ n }) => n)),
  })).sort((a, b) => a.firstEnclosure === b.firstEnclosure ? 0 : a.firstEnclosure < b.firstEnclosure ? -1 : 1)
    .map(({ animal }) => animal), [mapAnimals])
  const results = useMemo(() => query.trim()
    ? sortedAnimals.filter(animal => matchesMapAnimal(animal, query))
    : sortedAnimals, [query, sortedAnimals])
  const matches = useMemo(() => new Set(query.trim()
    ? results.flatMap((animal) => animal.enclosures.map(({ n }) => n))
    : selected), [query, results, selected])
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const shown = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function changePage(value: number) {
    setPage(value)
    resultsHeading.current?.focus()
  }

  function locateAnimal(animal: MapAnimal) {
    const enclosure = animal.enclosures.find(({ n }) => illustratedMapPoint(n))
    if (!enclosure) return
    setQuery('')
    setSelected(animal.enclosures.map(({ n }) => n))
    mapRef.current?.locate(animal.enclosures.map(({ n }) => n))
  }

  useEffect(() => {
    if (!fullscreen) return
    const dialog = dialogRef.current
    dialog?.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [fullscreen])

  function renderControls(expanded = false) {
    return (
      <div className="explore-toolbar">
        <div className="explore-toolbar-head">
          <h2>El mapa del zoo.</h2>
          <span className="explore-toolbar-kicker">UNSCH · Recorrido oficial</span>
        </div>
        <div className="explore-map-controls" role="group" aria-label="Controles del mapa">
          <div className="explore-map-view-controls" role="group" aria-label="Zoom y encuadre">
            <div className="explore-zoom">
              <button type="button" disabled={zoom <= MIN_ZOOM} aria-label="Reducir zoom" onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.5))} className="explore-map-control">−</button>
              <output aria-label="Nivel de zoom" aria-live="polite">{zoom * 100} %</output>
              <button type="button" disabled={zoom >= MAX_ZOOM} aria-label="Aumentar zoom" onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.5))} className="explore-map-control">+</button>
            </div>
            <button type="button" onClick={() => {
              setZoom(MIN_ZOOM)
              mapRef.current?.reset()
              expandedMapRef.current?.reset()
            }} className="explore-map-control explore-map-control--fit">Ajustar</button>
          </div>
          <div className="explore-map-actions" role="group" aria-label="Acciones del mapa">
            <button type="button" onClick={() => setFullscreen(!expanded)} className="explore-map-control explore-map-control--primary">
              {expanded ? 'Cerrar' : 'Ampliar pantalla'}
            </button>
            <button type="button" onClick={downloadMap} className="explore-map-control">Descargar</button>
          </div>
        </div>
      </div>
    )
  }

  function downloadMap() {
    const link = document.createElement('a')
    link.href = ILLUSTRATED_MAP.src
    link.download = 'mapa-ilustrado-totorilla.webp'
    link.click()
  }

  function renderMap(expanded = false) {
    return (
      <IllustratedMap
        ref={expanded ? expandedMapRef : mapRef}
        enclosures={enclosures}
        highlighted={matches}
        zoom={zoom}
        expanded={expanded}
        onChoose={(enclosure) => {
          setFullscreen(false)
          if (enclosure.animalSlugs.length !== 1) setQuery(String(enclosure.n))
        }}
      />
    )
  }

  return (
    <main ref={revealRef} className="discovery-page explore-page">
      <header className="discovery-intro explore-intro">
        <div className="discovery-container explore-intro-container">
          <div className="explore-intro-kicker">
            <span className="explore-kicker-dot" aria-hidden="true" />
            <span>Recorrido y Conservación</span>
          </div>
          <h1>Un mundo vivo<br /><span>por descubrir.</span></h1>
          <p className="explore-intro-lead">
            Explora el mapa interactivo oficial del zoológico, ubica los recintos y consulta el estado de visita de nuestras especies bajo el cuidado de nuestros profesionales.
          </p>
          <div className="explore-intro-pills" role="group" aria-label="Aspectos del zoológico">
            <span className="explore-pill">
              <PawIcon className="size-4" />
              <span><strong>57</strong> Especies protegidas</span>
            </span>
            <span className="explore-pill">
              <MapPinIcon className="size-4" />
              <span><strong>56</strong> Recintos señalizados</span>
            </span>
            <span className="explore-pill">
              <span className="explore-pill-dot" aria-hidden="true" />
              <span>Monitoreo biológico activo</span>
            </span>
          </div>
        </div>
      </header>

      <div className="discovery-container discovery-content">
      <section id="croquis" aria-label="Croquis interactivo del zoológico" className="explore-map">
        {renderControls()}
        {renderMap()}
        <div className="explore-map-guide" data-scroll-reveal="fade">
          <VisitLegend />
        </div>
      </section>
      {catalog.source==='loading'&&<p role="status" className="explore-catalog-status">Consultando disponibilidad…</p>}
      {catalog.error&&<p role="alert" className="discovery-feedback discovery-feedback--error">{catalog.error} <button type="button" onClick={()=>void catalog.refresh()} className="discovery-link">Actualizar catálogo</button></p>}

      <section id="fauna" aria-labelledby="map-fauna-heading" className="explore-fauna">
        <div className="explore-fauna-heading" data-scroll-reveal>
          <div className="explore-fauna-title">
            <div className="explore-fauna-copy">
              <span className="explore-fauna-kicker">Directorio de fauna</span>
              <h2 id="map-fauna-heading" ref={resultsHeading} tabIndex={-1}>Conoce a <span>nuestras especies.</span></h2>
              <p className="explore-fauna-subtitle">Consulta hábitat, número de recinto y estado de disponibilidad en tiempo real.</p>
            </div>
          </div>
          <div className="explore-search">
            <label htmlFor="map-search">Buscar por nombre o número</label>
            <div className="explore-search-field">
              <input id="map-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setSelected([]) }} placeholder="Ej. puma o 12" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda"><XIcon className="size-5" /></button>}
            </div>
          </div>
        </div>
        {results.length ? (
          <>
          <ul className="explore-directory">
            {shown.map((animal, index) => (
              <li key={animal.id} className={`explore-species explore-species--${animal.visitStatus}`} data-scroll-reveal="item" data-scroll-order={index % 3}>
                <div className="explore-species-media">
                  {animal.image
                    ? <img src={animal.image} alt="" width={320} height={320} loading="lazy" decoding="async" />
                    : <span className="explore-species-fallback" aria-hidden="true"><PawIcon className="size-8" /></span>}
                </div>
                <div className="explore-species-copy">
                  <div className="explore-species-head">
                    <h3>
                      {animal.href
                        ? <Link to={animal.href} className="explore-species-link">{animal.name}</Link>
                        : animal.name}
                    </h3>
                    <span className="explore-enclosures">
                      <span className="sr-only">{animal.enclosures.length === 1 ? 'Recinto' : 'Recintos'}: </span>
                      {animal.enclosures.map(({ n }, index) => <span key={n} className="explore-enclosure-number">{n}{index < animal.enclosures.length - 1 && <span className="sr-only">, </span>}</span>)}
                    </span>
                  </div>
                  <span className="explore-species-state" title={VISIT_STATES[animal.visitStatus]}>
                    <span className="explore-species-dot" aria-hidden="true" />
                    {VISIT_LABELS[animal.visitStatus]}
                  </span>
                  {animal.publicNotice&&<p className="explore-species-notice">{animal.publicNotice}</p>}
                  {animal.enclosures.filter(e=>e.status==='maintenance'&&e.publicNotice).map(e=><p key={e.id} className="explore-species-notice">Recinto {e.n}: {e.publicNotice}.</p>)}
                  <div className="explore-species-actions">
                    {animal.enclosures.some(({ n }) => illustratedMapPoint(n))
                      ? <button type="button" onClick={() => locateAnimal(animal)} aria-label={`Ubicar ${animal.name} en el mapa`} className="explore-locate"><MapPinIcon className="size-4" />Ubicar en mapa</button>
                      : <p className="explore-species-notice">Sin ubicación en el mapa ilustrado</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {pageCount > 1 && <nav aria-label="Páginas del directorio de fauna" className="explore-pagination">
            <button type="button" className="explore-map-control" disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)} aria-label="Página anterior">Anterior</button>
            <p role="status">Página {currentPage} de {pageCount} · {results.length} resultados</p>
            <button type="button" className="explore-map-control" disabled={currentPage === pageCount}
              onClick={() => changePage(currentPage + 1)} aria-label="Página siguiente">Siguiente</button>
          </nav>}
          </>
        ) : <div className="explore-empty"><h3>No encontramos especies con esa búsqueda.</h3><p>Prueba con otro nombre o número de recinto.</p><button type="button" onClick={() => setQuery('')} className="discovery-button">Ver todas las especies</button></div>}
      </section>
      </div>

      <dialog ref={dialogRef} onClose={() => setFullscreen(false)} onCancel={() => setFullscreen(false)} onClick={(event) => { if (event.target === event.currentTarget) setFullscreen(false) }} aria-label="Mapa interactivo en pantalla ampliada" className="explore-dialog">
        {renderControls(true)}
        {fullscreen && renderMap(true)}
        <p className="explore-dialog-help">Pulsa Escape o Cerrar para volver. Los puntos numerados también son interactivos aquí.</p>
      </dialog>
    </main>
  )
}
