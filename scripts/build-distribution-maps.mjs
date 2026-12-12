// Natural Earth (dominio público). Una geometría compartida por territorio, sin teselas externas.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const dir = 'artifacts/distribution'
await mkdir(dir, { recursive: true })
await mkdir('public/geography', { recursive: true })
const names = new Intl.DisplayNames('es-PE', { type: 'region' })
const regions = {}
for (const [file, dataset, simplify] of [
  ['countries', 'ne_50m_admin_0_countries', '27%'],
  ['peru', 'ne_10m_admin_1_states_provinces', '15%'],
]) {
  const res = await fetch(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/${dataset}.geojson`)
  if (!res.ok) throw new Error(`${dataset}: ${res.status}`)
  const { features } = await res.json()
  const shapes = new Map()
  for (const { properties: p, geometry } of features) {
    if (file === 'peru' && p.adm0_a3 !== 'PER') continue
    const code = file === 'countries' ? p.ISO_A2_EH : p.iso_3166_2
    if (code === '-99') continue
    if (file === 'peru') regions[code] = code === 'PE-LIM' ? 'Lima' : p.name
    for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
      const [x, y] = polygon[0][0]
      const id = code === 'FR' && x < -50 && y < 6 ? 'GF' : code
      if (!shapes.has(id)) shapes.set(id, [])
      shapes.get(id).push(polygon)
    }
  }
  const input = `${dir}/${file}.json`
  const output = `public/geography/${file}.json`
  await writeFile(input, JSON.stringify({ type: 'FeatureCollection', features: [...shapes].map(([code, coordinates]) =>
    ({ type: 'Feature', properties: { code }, geometry: { type: 'MultiPolygon', coordinates } })) }))
  execFileSync('npx', ['--yes', 'mapshaper@0.6.113', input, '-simplify', simplify, 'keep-shapes', '-o', 'force', 'precision=0.001', 'format=geojson', output],
    { shell: process.platform === 'win32', stdio: 'inherit' })
  const reduced = JSON.parse(await readFile(output, 'utf8'))
  if (reduced.features.some(f => !f.geometry) || reduced.features.length !== shapes.size) throw new Error('Límites incompletos')
  const labels = Object.fromEntries([...shapes.keys()].sort().map(code => [code, regions[code] ?? names.of(code)]))
  await writeFile(`shared/${file}.json`, JSON.stringify(labels, null, 2) + '\n')
}
