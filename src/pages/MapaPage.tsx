import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { ArrowRightIcon, MapPinIcon, XIcon } from '../components/icons'
import { matchesMapAnimal } from '../features/zoo/map-animals'
import type { MapAnimal } from '../features/zoo/map-animals'
import { useCatalog } from '../features/catalog/catalog.store'
import { buildCatalogMap } from '../features/catalog/catalog-map'
import VisitStatus, { VisitLegend } from '../features/catalog/VisitStatus'
import { MAP_TRAILS, trailsMarkup } from '../features/zoo/map-trails'
import { VISIT_STATES } from '../../shared/fauna.mjs'
import type { VisitState } from '../features/catalog/catalog.types'
import '../features/catalog/catalog.css'

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const controlBase = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border disabled:cursor-not-allowed disabled:opacity-40'
const mapControl = `${controlBase} border-border text-foreground hover:not-disabled:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary aria-pressed:hover:bg-jungle-deep`

export default function MapaPage() {
  const [searchParams] = useSearchParams()
  const enclosureFilter = searchParams.get('recinto') ?? ''
  return <MapaContent key={enclosureFilter} enclosureFilter={enclosureFilter} />
}

function MapaContent({ enclosureFilter }: { enclosureFilter: string }) {
  const catalog=useCatalog()
  const {animals:mapAnimals,enclosures}=useMemo(()=>buildCatalogMap(catalog.data,catalog.source==='database'||catalog.source==='seed'),[catalog.data,catalog.source])
  const [zoom, setZoom] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [query, setQuery] = useState(enclosureFilter)
  const [onlyProfiles, setOnlyProfiles] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const dialogRef = useRef<HTMLDialogElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const expandedMapRef = useRef<HTMLDivElement>(null)
  const initiallyCentered=useRef(false)
  const results = useMemo(() => mapAnimals.filter((animal) => (
    matchesMapAnimal(animal, query) && (!onlyProfiles || animal.href !== null)
  )), [query, onlyProfiles, mapAnimals])
  const matches = new Set(query.trim() || onlyProfiles
    ? results.flatMap((animal) => animal.enclosures.map(({ n }) => n))
    : selected)

  const centerMap=useCallback((viewport:HTMLDivElement|null)=> {
    if(!viewport)return
    const points=enclosures.flatMap(e=>e.position?[e.position]:[])
    if(!points.length)return
    const x=(Math.min(...points.map(p=>p[0]))+Math.max(...points.map(p=>p[0])))/2
    const y=(Math.min(...points.map(p=>p[1]))+Math.max(...points.map(p=>p[1])))/2
    viewport.scrollTo({left:x/1920*viewport.scrollWidth-viewport.clientWidth/2,top:y/1080*viewport.scrollHeight-viewport.clientHeight/2})
  },[enclosures])
  useEffect(()=>{
    if(initiallyCentered.current||catalog.source==='loading')return
    const frame=requestAnimationFrame(()=>{centerMap(mapRef.current);initiallyCentered.current=true})
    return ()=>cancelAnimationFrame(frame)
  },[catalog.source,centerMap])

  function locateAnimal(animal: MapAnimal) {
    const enclosure = animal.enclosures.find(({ position }) => position)
    if (!enclosure?.position || !mapRef.current) return
    setQuery('')
    setOnlyProfiles(false)
    setSelected(animal.enclosures.map(({ n }) => n))
    const viewport = mapRef.current
    viewport.scrollIntoView({ block: 'start' })
    viewport.scrollTo({
      left: enclosure.position[0] / 1920 * viewport.scrollWidth - viewport.clientWidth / 2,
      top: enclosure.position[1] / 1080 * viewport.scrollHeight - viewport.clientHeight / 2,
    })
    viewport.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!fullscreen) return
    const dialog = dialogRef.current
    dialog?.showModal()
    const frame=requestAnimationFrame(()=>centerMap(expandedMapRef.current))
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
    }
  }, [fullscreen,centerMap])

  function renderControls(expanded = false) {
    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card p-3 sm:px-5">
        <p className="mr-auto flex items-center gap-2 text-sm font-bold text-foreground">
          <MapPinIcon className="size-4 text-primary" />
          Croquis interactivo
        </p>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Controles del mapa">
          <button type="button" disabled={zoom <= MIN_ZOOM} aria-label="Reducir zoom" onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.5))} className={mapControl}>−</button>
          <output aria-live="polite" className="w-16 text-center text-sm font-bold">{zoom * 100} %</output>
          <button type="button" disabled={zoom >= MAX_ZOOM} aria-label="Aumentar zoom" onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.5))} className={mapControl}>+</button>
          <button type="button" onClick={() => {setZoom(MIN_ZOOM);requestAnimationFrame(()=>centerMap(expanded?expandedMapRef.current:mapRef.current))}} className={`${mapControl} px-3 text-sm`}>Ajustar</button>
          <button type="button" onClick={() => setFullscreen(!expanded)} className={`${mapControl} px-3 text-sm`}>
            {expanded ? 'Cerrar' : 'Ampliar pantalla'}
          </button>
          <button type="button" onClick={downloadMap} className={`${mapControl} px-3 text-sm`}>Descargar</button>
        </div>
      </div>
    )
  }

  function downloadMap() {
    const colors={available:'#15803d',unavailable:'#b45309',maintenance:'#b91c1c',unknown:'#516456'}
    const points=enclosures.filter(e=>e.position).map(e=>`<g><circle cx="${e.position![0]}" cy="${e.position![1]}" r="14" fill="#faf8f1" stroke="${colors[e.statusForVisit as keyof typeof colors]}" stroke-width="3"/><text x="${e.position![0]}" y="${e.position![1]+5}" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#20382b">${e.n}</text></g>`).join('')
    const blob=new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#faf8f1"/>${trailsMarkup()}${points}<text x="160" y="1000" font-family="sans-serif" font-size="20" fill="#20382b">Verde: disponible · Ámbar: temporalmente no disponible · Rojo: mantenimiento</text></svg>`],{type:'image/svg+xml'})
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='mapa-totorilla.svg';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  function renderMap(expanded = false) {
    return (
      <div ref={expanded ? expandedMapRef : mapRef} className={`${expanded ? 'max-h-[70dvh]' : 'max-h-[70vh]'} scroll-mt-28 overflow-auto overscroll-contain bg-cream`} tabIndex={0} aria-label="Mapa desplazable. Usa las flechas para recorrerlo y Tab para elegir un recinto.">
        <div className="relative min-w-[1600px]" style={{ width: `max(${zoom * 100}%, ${1600 * zoom}px)` }}>
          <svg viewBox="0 0 1920 1080" aria-hidden="true" className="schematic-trails">
            <g fill="none" stroke="#ccd7c7" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">{MAP_TRAILS.map((d,i)=><path key={i} d={d}/>)}</g>
            <g fill="none" stroke="#516456" strokeWidth="2" strokeLinecap="round">{MAP_TRAILS.map((d,i)=><path key={i} d={d}/>)}</g>
          </svg>
          {enclosures.map((enclosure) => {
            if (!enclosure.position) return null
            const highlighted = matches.has(enclosure.n)
            return (
              <Link
                key={enclosure.n}
                to={enclosure.href}
                onClick={() => {
                  setFullscreen(false)
                  if (enclosure.animalSlugs.length !== 1) { setQuery(String(enclosure.n)); setOnlyProfiles(false) }
                }}
                aria-label={`Recinto ${enclosure.n}: ${enclosure.name}. ${VISIT_STATES[enclosure.statusForVisit as VisitState]}. ${enclosure.animalSlugs.length !== 1 ? 'Elegir ficha de sus animales.' : 'Ver ficha del animal.'}`}
                title={`${enclosure.n}. ${enclosure.name}. ${VISIT_STATES[enclosure.statusForVisit as VisitState]}`}
                className={`map-number map-number--${enclosure.statusForVisit} ${highlighted?'map-number--selected':''}`}
                style={{ left: `${enclosure.position[0] / 1920 * 100}%`, top: `${enclosure.position[1] / 1080 * 100}%` }}
              >
                <span aria-hidden="true">{enclosure.n}</span>
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <main className="inner-container [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-3">
      <PageHeader title="Explora Totorilla" description="Sigue los senderos, encuentra a tus animales favoritos y conoce las especies que viven en el zoológico." />

      <nav aria-label="Secciones del mapa" className="mt-6 flex flex-wrap gap-2">
        <Link to="#croquis" className={`${mapControl} gap-2 bg-card px-5 text-sm font-semibold`}><MapPinIcon className="size-4" />Ver mapa</Link>
        <Link to="#fauna" className={`${controlBase} border-primary bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-jungle-deep`}>Buscar un animal<ArrowRightIcon className="ml-2 size-4" /></Link>
      </nav>

      <section id="croquis" aria-label="Croquis interactivo del zoológico" className="mt-6 scroll-mt-28 overflow-hidden rounded-3xl border border-border bg-card">
        {renderControls()}
        {renderMap()}
        <p className="border-t border-border px-5 py-3 text-center text-xs text-muted-foreground">
          El mapa mantiene una escala legible para separar sus puntos. Desliza horizontalmente o usa la búsqueda y «Ubicar en mapa» para encontrar un animal.
        </p>
      </section>
      <VisitLegend />
      <p className="mt-3 text-sm text-muted-foreground">Esquema orientativo: conserva las posiciones del croquis original, no representa distancias a escala. El recinto 60 no tiene una posición confirmada.</p>
      {catalog.source==='loading'&&<p role="status" className="mt-3">Consultando disponibilidad…</p>}
      {catalog.error&&<p role="alert" className="mt-3">{catalog.error} <button type="button" onClick={()=>void catalog.refresh()} className="inner-link">Actualizar catálogo</button></p>}

      <section id="fauna" aria-labelledby="map-fauna-heading" className="mt-12 scroll-mt-28 sm:mt-16">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <h2 id="map-fauna-heading" className="font-heading text-3xl font-semibold text-foreground">Nuestros animales</h2>
            <p className="mt-2 text-sm text-muted-foreground">Cada animal, una sola vez. Los números indican sus recintos.</p>
          </div>
          <div className="w-full md:max-w-sm">
            <label htmlFor="map-search" className="mb-2 block text-sm font-semibold">Buscar por nombre o número</label>
            <div className="relative">
              <input id="map-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setSelected([]) }} placeholder="Ej. vizcacha, puma o 12" className="min-h-12 w-full rounded-2xl border border-border bg-card py-3 pr-12 pl-4 text-sm text-foreground [&::-webkit-search-cancel-button]:hidden" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda" className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:text-primary"><XIcon className="size-4" /></button>}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="group" aria-label="Filtrar animales">
            <button type="button" onClick={() => setOnlyProfiles(false)} aria-pressed={!onlyProfiles} className={`${mapControl} bg-card px-4 text-sm font-semibold`}>Todos</button>
            <button type="button" onClick={() => setOnlyProfiles(true)} aria-pressed={onlyProfiles} className={`${mapControl} bg-card px-4 text-sm font-semibold`}>Con ficha educativa</button>
          </div>
          <p role="status" className="text-sm text-muted-foreground">{results.length} {results.length === 1 ? 'animal encontrado' : 'animales encontrados'}</p>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Las fichas educativas se pueden consultar aunque un recinto esté cerrado. Los recursos provisionales y las identificaciones pendientes se señalan en cada ficha.</p>
        {results.length ? (
          <ul className="map-directory mt-5 grid sm:grid-cols-2 lg:grid-cols-3">
            {results.map((animal) => (
              <li key={animal.id} className={`map-animal visit-card visit-card--${animal.visitStatus} flex gap-4 transition-colors`}>
                {animal.image&&<img src={animal.image} alt="" width={88} height={88} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover sm:size-22" />}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    <span>{animal.enclosures.length === 1 ? 'Recinto' : 'Recintos'}</span>
                    {animal.enclosures.map(({ n }) => <span key={n} className="inline-flex min-w-6 items-center justify-center rounded-md bg-primary-soft px-1.5 py-0.5 font-bold text-primary">{n}</span>)}
                  </p>
                  <h3 className="mt-1 font-heading text-lg leading-snug font-semibold text-foreground">{animal.name}</h3>
                  <VisitStatus status={animal.visitStatus}/>
                  {animal.publicNotice&&<p className="mt-2 text-sm">{animal.publicNotice}</p>}
                  {animal.enclosures.filter(e=>e.status==='maintenance').map(e=><p key={e.id} className="mt-2 text-sm">Recinto {e.n}: {e.publicNotice||'en mantenimiento'}.</p>)}
                  <div className="flex flex-wrap gap-x-4">
                    {animal.href && <Link to={animal.href} className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline">Ver ficha<ArrowRightIcon /></Link>}
                    {animal.enclosures.some(({ position }) => position)
                      ? <button type="button" onClick={() => locateAnimal(animal)} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg text-sm font-semibold text-primary hover:underline"><MapPinIcon className="size-4" />Ubicar en mapa</button>
                      : <p className="mt-2 text-xs text-muted-foreground">Solo en la leyenda del mapa</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-8 text-center"><p className="font-semibold">No encontramos animales con esos filtros.</p><button type="button" onClick={() => { setQuery(''); setOnlyProfiles(false) }} className="mt-3 min-h-11 cursor-pointer rounded-full bg-primary px-5 text-sm font-semibold text-on-primary">Ver todos los animales</button></div>}
      </section>

      <dialog ref={dialogRef} onClose={() => setFullscreen(false)} onCancel={() => setFullscreen(false)} onClick={(event) => { if (event.target === event.currentTarget) setFullscreen(false) }} aria-label="Mapa interactivo en pantalla ampliada" className="m-auto max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[1800px] overflow-auto rounded-[20px] border border-border bg-card p-0 text-foreground backdrop:bg-black/80">
        {renderControls(true)}
        {renderMap(true)}
        <p className="border-t border-border p-3 text-center text-xs text-muted-foreground">Pulsa Escape o Cerrar para volver. Los puntos numerados también son interactivos aquí.</p>
      </dialog>
    </main>
  )
}
