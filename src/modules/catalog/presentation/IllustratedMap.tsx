import { useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, Ref } from 'react'
import { Link } from 'react-router-dom'
import type { buildCatalogMap, VisitState } from '../domain/index'
import { VISIT_STATES } from '../../../../shared/fauna.mjs'
import { ILLUSTRATED_MAP, ILLUSTRATED_MAP_POINTS, illustratedMapPoint } from './illustrated-map'

type Enclosure = ReturnType<typeof buildCatalogMap>['enclosures'][number]

export interface IllustratedMapHandle {
  reset: () => void
  locate: (ns: number[]) => void
}

interface IllustratedMapProps {
  ref: Ref<IllustratedMapHandle>
  enclosures: Enclosure[]
  highlighted: ReadonlySet<number>
  zoom: number
  expanded?: boolean
  onChoose: (enclosure: Enclosure) => void
}

const MOBILE_QUERY = '(max-width: 639px)'
function subscribeMobile(callback: () => void) {
  const media = window.matchMedia(MOBILE_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const getMobile = () => window.matchMedia(MOBILE_QUERY).matches
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export default function IllustratedMap({ ref, enclosures, highlighted, zoom, expanded = false, onChoose }: IllustratedMapProps) {
  const mobile = useSyncExternalStore(subscribeMobile, getMobile, () => false)
  const frameRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const [center, setCenter] = useState({ x: .5, y: .5 })
  const [dragging, setDragging] = useState(false)
  const [fitWidth, setFitWidth] = useState<number | null>(null)
  const [locatingKey, setLocatingKey] = useState<{ ns: number[]; id: number } | null>(null)
  const locatingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const byNumber = new Map(enclosures.map(enclosure => [enclosure.n, enclosure]))
  const offsetX = clamp(.5 - center.x * zoom, 1 - zoom, 0)
  const offsetY = clamp(.5 - center.y * zoom, 1 - zoom, 0)

  // La vista ampliada ajusta también su altura disponible, sin scroll de escritorio.
  useLayoutEffect(() => {
    if (!expanded || !frameRef.current) return
    const frame = frameRef.current
    const dialog = frame.closest('dialog')
    if (!dialog) return
    const toolbar = dialog.querySelector<HTMLElement>('.explore-toolbar')
    const help = dialog.querySelector<HTMLElement>('.explore-dialog-help')
    function measure() {
      const available = Math.max(120, window.innerHeight - (toolbar?.offsetHeight ?? 0) - (help?.offsetHeight ?? 0) - 48)
      setFitWidth(available * ILLUSTRATED_MAP.width / ILLUSTRATED_MAP.height)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(dialog)
    if (toolbar) observer.observe(toolbar)
    if (help) observer.observe(help)
    window.addEventListener('resize', measure)
    measure()
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [expanded])

  function revealPoint(x: number, y: number) {
    const viewport = viewportRef.current
    const scene = sceneRef.current
    if (!viewport || !scene) return
    if (mobile) {
      viewport.scrollTo({ left: x * scene.offsetWidth - viewport.clientWidth / 2, top: 0 })
    } else {
      setCenter({ x, y })
    }
  }

  useImperativeHandle(ref, () => ({
    reset() {
      setCenter({ x: .5, y: .5 })
      viewportRef.current?.scrollTo({ left: 0, top: 0 })
    },
    locate(ns) {
      const first = ns.find((n) => illustratedMapPoint(n))
      if (first === undefined) return
      const point = illustratedMapPoint(first)!
      revealPoint(point[1] / ILLUSTRATED_MAP.width, point[2] / ILLUSTRATED_MAP.height)
      viewportRef.current?.scrollIntoView({ block: 'start' })
      viewportRef.current?.focus({ preventScroll: true })
      if (locatingTimer.current) clearTimeout(locatingTimer.current)
      setLocatingKey({ ns, id: Date.now() })
      locatingTimer.current = setTimeout(() => setLocatingKey(null), 2800)
    },
  }))

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false
    if (mobile || zoom === 1 || event.button !== 0 || !event.isPrimary) return
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      cx: (.5 - offsetX) / zoom, cy: (.5 - offsetY) / zoom, moved: false,
    }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (!current.moved && Math.hypot(dx, dy) < 5) return
    current.moved = true
    suppressClick.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    const { width, height } = event.currentTarget.getBoundingClientRect()
    const min = .5 / zoom
    setCenter({
      x: clamp(current.cx - dx / width / zoom, min, 1 - min),
      y: clamp(current.cy - dy / height / zoom, min, 1 - min),
    })
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    drag.current = null
    setDragging(false)
  }

  function panWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || mobile || zoom === 1) return
    const directions: Record<string, readonly [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const min = .5 / zoom
    setCenter({
      x: clamp((.5 - offsetX) / zoom + direction[0] * .12 / zoom, min, 1 - min),
      y: clamp((.5 - offsetY) / zoom + direction[1] * .12 / zoom, min, 1 - min),
    })
  }

  const style = {
    '--map-zoom': zoom,
    '--map-fit-width': fitWidth ? `${fitWidth}px` : '100%',
    // En móvil, separar los recintos adyacentes sin cambiar sus coordenadas.
    '--map-mobile-width': expanded && fitWidth ? `${Math.min(1200, fitWidth)}px` : '1200px',
  } as CSSProperties

  return (
    <div ref={frameRef} className="illustrated-map-frame" style={style}>
      <div
        ref={viewportRef}
        className={`explore-map-viewport${zoom > 1 ? ' is-zoomed' : ''}${dragging ? ' is-dragging' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={mobile ? 'Mapa ilustrado. Desliza horizontalmente y selecciona un número para conocer sus especies.' : 'Mapa ilustrado. Usa Tab para elegir un recinto. Con zoom, arrastra o usa las teclas de dirección para mover el mapa.'}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => { drag.current = null; setDragging(false) }}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={panWithKeyboard}
        onClickCapture={(event) => {
          if (suppressClick.current && event.detail > 0) { event.preventDefault(); event.stopPropagation() }
        }}
      >
        <div
          ref={sceneRef}
          className="illustrated-map-scene"
          style={mobile ? undefined : { transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) scale(${zoom})` }}
        >
          <img src={ILLUSTRATED_MAP.src} width={ILLUSTRATED_MAP.width} height={ILLUSTRATED_MAP.height} alt="Mapa ilustrado del zoológico La Totorilla, con senderos, recintos numerados y servicios." draggable={false} decoding="async" fetchPriority="low" />
          {ILLUSTRATED_MAP_POINTS.map(([n, x, y], index) => {
            const enclosure = byNumber.get(n)
            if (!enclosure) return null
            const label = `Recinto ${n}: ${enclosure.name}. ${VISIT_STATES[enclosure.statusForVisit as VisitState]}. ${enclosure.animalSlugs.length !== 1 ? 'Elegir ficha de sus especies.' : 'Ver ficha de la especie.'}`
            return (
              <Link
                key={`${n}-${index}`}
                to={enclosure.href}
                className={`illustrated-map-point map-number--${enclosure.statusForVisit}${highlighted.has(n) ? ' is-highlighted' : ''}${locatingKey?.ns.includes(n) ? ' is-locating' : ''}`}
                style={{ left: `${x / ILLUSTRATED_MAP.width * 100}%`, top: `${y / ILLUSTRATED_MAP.height * 100}%` }}
                aria-label={label}
                title={`${n}. ${enclosure.name}. ${VISIT_STATES[enclosure.statusForVisit as VisitState]}`}
                data-enclosure={n}
                data-locate-id={locatingKey?.ns.includes(n) ? locatingKey.id : undefined}
                onClick={() => onChoose(enclosure)}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible') && (mobile || zoom > 1)) revealPoint(x / ILLUSTRATED_MAP.width, y / ILLUSTRATED_MAP.height)
                }}
              ><span aria-hidden="true">{n}</span></Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
