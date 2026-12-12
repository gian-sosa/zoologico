import { useState } from 'react'
import type { Animal } from '../../../features/animals/animals.data'
import { distributionFor, territories, type Layer } from '../../../features/animals/distribution'
import { uicnReference } from '../../../features/animals/uicn'
import { RangeMap, LayerSwitch } from './RangeMap'

function Source({ url, label }: { url?: string; label: string }) {
  if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:') return null
  return <a href={url} target="_blank" rel="noreferrer">{label} · {new URL(url).hostname.replace(/^www\./, '')}</a>
}

export default function SpeciesDistribution({ animal }: { animal: Animal }) {
  const [view, setView] = useState<Layer>('countries')
  const data = distributionFor(animal)
  if (!data?.countries.length) return null
  const layer = data.regions.length ? view : 'countries'
  const regional = layer === 'regions'
  const reference = uicnReference(animal)
  const selected = data[layer]
  const names = selected.map(id => territories[layer][id]).sort((a, b) => a.localeCompare(b, 'es'))
  const { altitudeMin: min, altitudeMax: max } = data
  const altitude = min != null && max != null ? `${min} – ${max}` : min != null ? `Desde ${min}` : max != null ? `Hasta ${max}` : ''
  return <section className="range-section" aria-label="Distribución geográfica">
    <div className="range-heading">
      <h2>¿Dónde vive?</h2>
      {!!data.regions.length && <LayerSwitch layer={layer} onChange={setView} />}
    </div>
    <div className="range-layout">
      <div>
        <RangeMap key={selected.join(',')} layer={layer} selected={selected} />
        <div className="range-caption">
          <span><b aria-hidden="true" />{regional ? 'Regiones con registros' : 'Países y territorios con registros'}</span>
          <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Mapa: Natural Earth</a>
        </div>
      </div>
      <div className="range-details">
        {reference && <p className="range-taxon">Especie de referencia: <i>{reference.taxon}</i></p>}
        {data.description && <p>{data.description}</p>}
        <div aria-live="polite">
          <h3>{regional ? 'En el Perú' : 'Países y territorios'} ({names.length})</h3>
          <p>{names.slice(0, 8).join(', ')}</p>
          {names.length > 8 && <details key={layer}><summary>Ver {names.length - 8} más</summary><p>{names.slice(8).join(', ')}</p></details>}
        </div>
        {altitude && <div><h3>Altitud documentada</h3><p>{altitude} m s. n. m.</p></div>}
        <p className="range-note">El color indica registros en parte del territorio. Las zonas sin resaltar también pueden tener presencia de la especie.</p>
        <div className="range-sources">
          <Source url={regional && data.regionalSourceUrl || data.sourceUrl} label="Registros" />
          {altitude && <Source url={data.altitudeSourceUrl} label="Altitud" />}
        </div>
      </div>
    </div>
  </section>
}
