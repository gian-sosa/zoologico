import { useEffect, useRef, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import type { Bounds, LatLng, Map as LeafletMap, Polygon } from 'leaflet'
import { territories, type Layer } from '../../../features/animals/distribution'
import 'leaflet/dist/leaflet.css'
import './distribution.css'

interface MapProps {
  layer: Layer
  selected: string[]
  onToggle?: (code: string) => void
  disabled?: boolean
}

function style(selected: boolean) {
  return {
    fillColor: selected ? '#217355' : '#d3dfd2', fillOpacity: 1,
    color: selected ? '#f9faf0' : '#99b1a3', weight: selected ? 1.5 : 0.7,
  }
}

function MapCanvas({ layer, selected, onToggle, disabled }: MapProps) {
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const reset = useRef<() => void>(() => {})
  const paths = useRef(new Map<string, Polygon>())
  const live = useRef({ selected, onToggle, disabled })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = useState(0)
  const [info, setInfo] = useState('')
  const regional = layer === 'regions'

  useEffect(() => {
    live.current = { selected, onToggle, disabled }
    paths.current.forEach((path, code) => path.setStyle(style(selected.includes(code))))
  }, [selected, onToggle, disabled])

  useEffect(() => {
    const controller = new AbortController()
    const node = host.current!
    const layers = paths.current
    let observer: ResizeObserver | undefined
    async function draw() {
      const [L, response] = await Promise.all([
        import('leaflet'),
        fetch(`/geography/${regional ? 'peru' : 'countries'}.json`, { signal: controller.signal }),
      ])
      if (!response.ok) throw new Error('Geometría no disponible')
      const data: FeatureCollection = await response.json()
      if (controller.signal.aborted) return
      const instance = L.map(node, {
        crs: L.CRS.EPSG4326, zoomControl: false, attributionControl: false, scrollWheelZoom: false,
        zoomSnap: 0.1, minZoom: regional ? 2 : -2, maxZoom: 11, zoomAnimation: false, doubleClickZoom: false,
        maxBounds: regional ? [[-23, -87], [5, -63]] : [[-90, -180], [90, 180]],
        maxBoundsViscosity: 1,
        dragging: !L.Browser.mobile || !!node.closest('dialog.range-dialog'),
      })
      map.current = instance
      const group = L.geoJSON(data, {
        style: f => style(live.current.selected.includes(f?.properties.code)),
        onEachFeature(feature, path) {
          const code: string = feature.properties.code
          const label = territories[layer][code]
          const polygon = path as Polygon
          polygon.on('add', () => polygon.getElement()?.setAttribute('data-territory', code))
          layers.set(code, polygon)
          path.bindTooltip(label, { sticky: true, direction: 'top' })
          path.on('mouseover', () => polygon.setStyle({ fillColor: '#e9ba50' }))
          path.on('mouseout', () => polygon.setStyle(style(live.current.selected.includes(code))))
          path.on('click', () => {
            const current = live.current
            if (current.disabled) return
            if (current.onToggle) current.onToggle(code)
            else setInfo(`${label} · ${current.selected.includes(code) ? 'Con registros' : 'Sin destacar en este mapa'}`)
          })
        },
      })
      reset.current = () => {
        const bounds = L.latLngBounds([])
        const codes = live.current.selected
        if (regional || !codes.length || codes.length > 60) bounds.extend(group.getBounds())
        else for (const code of codes) {
          // Evitar que islas al otro lado del meridiano amplíen la vista a todo el planeta.
          if (code === 'US') bounds.extend(L.latLngBounds([18, -168], [72, -66]))
          else if (code === 'RU') bounds.extend(L.latLngBounds([41, 19], [82, 180]))
          else if (layers.has(code)) bounds.extend(layers.get(code)!.getBounds())
        }
        if (!bounds.isValid()) bounds.extend(group.getBounds())
        const inset = bounds.getEast() - bounds.getWest() > 250 ? 12 : Math.min(64, node.clientWidth * 0.16)
        instance.fitBounds(bounds, { padding: [inset, 30], maxZoom: 8, animate: false })
      }
      reset.current()
      group.addTo(instance)
      // Nombres sobre la porción principal de cada territorio, solo cuando hay espacio.
      if (!live.current.onToggle) {
        const labels = L.layerGroup().addTo(instance)
        const updateLabels = () => {
          labels.clearLayers()
          const occupied: Bounds[] = []
          for (const code of live.current.selected) {
            const polygon = layers.get(code)
            if (!polygon || !instance.getBounds().intersects(polygon.getBounds())) continue
            const label = territories[layer][code]
            const width = label.length * 8 + 14
            const latlngs = polygon.getLatLngs() as LatLng[][] | LatLng[][][]
            const rings = Array.isArray(latlngs[0][0]) ? latlngs as LatLng[][][] : [latlngs as LatLng[][]]
            const main = rings.reduce((a, b) => a[0].length > b[0].length ? a : b)
            const bounds = L.latLngBounds(main[0])
            const size = instance.latLngToLayerPoint(bounds.getSouthEast()).subtract(instance.latLngToLayerPoint(bounds.getNorthWest()))
            if (size.x < width || size.y < 36) continue
            const position = L.PolyUtil.polygonCenter(main[0], instance.options.crs!)
            const center = instance.latLngToContainerPoint(position)
            const box = L.bounds(center.subtract([width / 2, 14]), center.add([width / 2, 14]))
            if (occupied.some(b => b.intersects(box))) continue
            occupied.push(box)
            L.marker(position, { interactive: false, keyboard: false, icon: L.divIcon({
              className: 'range-label', iconSize: [width, 24], html: label,
            }) }).addTo(labels)
          }
        }
        instance.on('moveend', updateLabels)
        updateLabels()
      }
      observer = new ResizeObserver(() => {
        instance.invalidateSize({ animate: false })
        reset.current()
      })
      observer.observe(node)
      setState('ready')
    }
    draw().catch(() => { if (!controller.signal.aborted) setState('error') })
    return () => {
      controller.abort()
      observer?.disconnect()
      map.current?.remove()
      map.current = null
      layers.clear()
    }
  }, [layer, regional, retry])

  return <>
    <div className="range-canvas" ref={host} aria-label={regional ? 'Mapa de departamentos del Perú' : 'Mapa de países'} role="region" />
    {state === 'ready' ? <>
      <div className="range-zoom">
        <button type="button" aria-label="Acercar mapa" onClick={() => map.current?.zoomIn()}>+</button>
        <button type="button" aria-label="Alejar mapa" onClick={() => map.current?.zoomOut()}>−</button>
        <button type="button" aria-label="Centrar mapa" title="Centrar mapa" onClick={() => { reset.current(); setInfo('') }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/></svg>
        </button>
      </div>
      {info && <button type="button" className="range-info" onClick={() => setInfo('')}>{info} ×</button>}
    </> : <div className="range-loading" role="status">
      {state === 'loading' ? 'Cargando mapa…' : <button type="button" onClick={() => { setState('loading'); setRetry(n => n + 1) }}>No se pudo cargar el mapa. Reintentar</button>}
    </div>}
  </>
}

export function RangeMap(props: MapProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  return <div className="range-frame">
    <MapCanvas key={props.layer} {...props} />
    <button className="range-expand" type="button" aria-label="Ampliar mapa a pantalla completa" title="Pantalla completa"
      onClick={() => { dialog.current?.showModal(); setExpanded(true) }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7"/></svg>
    </button>
    <dialog className="range-dialog" ref={dialog} aria-label="Mapa en pantalla completa" onClose={() => setExpanded(false)}>
      {expanded && <MapCanvas {...props} />}
      <button className="range-expand" type="button" aria-label="Cerrar mapa" onClick={() => dialog.current?.close()}>×</button>
    </dialog>
  </div>
}

export function LayerSwitch({ layer, onChange }: { layer: Layer; onChange: (layer: Layer) => void }) {
  return <div className="range-switch" role="group" aria-label="Vista geográfica">
    <button type="button" aria-pressed={layer === 'countries'} onClick={() => onChange('countries')}>Países</button>
    <button type="button" aria-pressed={layer === 'regions'} onClick={() => onChange('regions')}>Perú por regiones</button>
  </div>
}
