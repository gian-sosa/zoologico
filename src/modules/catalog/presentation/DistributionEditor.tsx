import { useState } from 'react'
import type { Animal, Distribution } from '../../../features/animals/animals.data'
import { distributionFor, territories, type Layer } from '../../../features/animals/distribution'
import { TextField } from './FaunaFields'
import { RangeMap, LayerSwitch } from './RangeMap'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export default function DistributionEditor({ profile, onChange, disabled }: {
  profile: Animal
  onChange: (value: Animal['distribution']) => void
  disabled: boolean
}) {
  const [layer, setLayer] = useState<Layer>('countries')
  const [query, setQuery] = useState('')
  const data = distributionFor(profile)
  const regional = layer === 'regions'
  const names = territories[layer]
  const options = Object.keys(names).filter(code => normalize(names[code]).includes(normalize(query)))
    .sort((a, b) => names[a].localeCompare(names[b], 'es'))
  const selected = data?.[layer] ?? []
  function patch(values: Partial<Distribution>) {
    if (data) onChange({ ...data, ...values })
  }
  function update(codes: string[]) {
    if (!data || disabled) return
    if (regional) {
      patch({ regions: codes, countries: codes.length && !data.countries.includes('PE') ? [...data.countries, 'PE'] : data.countries })
    } else {
      if (!codes.includes('PE') && data.regions.length && !window.confirm('Quitar Perú también quita los departamentos seleccionados. ¿Continuar?')) return
      patch({ countries: codes, regions: codes.includes('PE') ? data.regions : [] })
    }
  }
  function toggle(code: string) {
    update(selected.includes(code) ? selected.filter(id => id !== code) : [...selected, code])
  }
  return <fieldset disabled={disabled} id="sec-distribucion" aria-labelledby="range-editor-title" className="range-editor scroll-mt-36 min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm">
    <div className="range-heading">
      <h4 id="range-editor-title" className="font-heading text-lg font-bold">Distribución geográfica</h4>
      {data && <LayerSwitch layer={layer} onChange={value => { setLayer(value); setQuery('') }} />}
    </div>
    {!data ? <div className="fauna-actions">
      <button type="button" onClick={() => onChange({ countries: [], regions: [], description: '', sourceUrl: '' })}>Añadir mapa</button>
      {profile.distribution === null && distributionFor({ ...profile, distribution: undefined }) &&
        <button type="button" onClick={() => onChange(undefined)}>Recuperar mapa de referencia</button>}
    </div> : <>
      <p className="fauna-hint">Selecciona territorios en el mapa o en la lista. Al marcar un departamento se añade Perú. Usa «Previsualizar ficha» para ver el resultado.</p>
      <div className="range-layout">
        <RangeMap layer={layer} selected={selected} onToggle={toggle} disabled={disabled} />
        <div className="range-picker">
          <label className="fauna-field"><span>{regional ? 'Buscar departamento' : 'Buscar país o territorio'}</span>
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
          </label>
          <div className="range-options">
            {options.map(id => <label key={id}>
              <input type="checkbox" checked={selected.includes(id)} onChange={() => toggle(id)} />{names[id]}
            </label>)}
            {!options.length && <p role="status">No hay coincidencias.</p>}
          </div>
        </div>
      </div>
      <div className="range-chosen">
        <strong aria-live="polite">Selección ({selected.length})</strong>
        {selected.map(id => <button key={id} type="button" aria-label={`Quitar ${names[id]}`} onClick={() => toggle(id)}>{names[id]} ×</button>)}
        {!!selected.length && <button type="button" onClick={() => update([])}>Limpiar selección</button>}
      </div>
      <div className="fauna-fields">
        <TextField label="Descripción geográfica" value={data.description} area wide onChange={description => patch({ description })} />
        <TextField label="Fuente de distribución (HTTPS)" type="url" required value={data.sourceUrl} onChange={sourceUrl => patch({ sourceUrl })} />
        {!!data.regions.length && <TextField label="Fuente de los departamentos (opcional)" type="url" value={data.regionalSourceUrl ?? ''} onChange={regionalSourceUrl => patch({ regionalSourceUrl })} />}
        {(['altitudeMin', 'altitudeMax'] as const).map(key => <TextField key={key} label={`Altitud ${key === 'altitudeMin' ? 'mínima' : 'máxima'} (m s. n. m.)`}
          type="number" min={-500} max={9000} value={String(data[key] ?? '')} onChange={value => patch({ [key]: value ? Number(value) : undefined })} />)}
        {(data.altitudeMin != null || data.altitudeMax != null) && <TextField label="Fuente de altitud (opcional)" type="url" wide value={data.altitudeSourceUrl ?? ''} onChange={altitudeSourceUrl => patch({ altitudeSourceUrl })} />}
      </div>
      <div className="fauna-actions">
        <button type="button" onClick={() => { if (window.confirm('¿Quitar el mapa de esta ficha? El cambio se aplicará al guardar.')) onChange(null) }}>Quitar mapa</button>
      </div>
    </>}
  </fieldset>
}
