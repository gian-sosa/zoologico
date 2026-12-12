// Consulta de trabajo reproducible. Las observaciones son evidencia, no límites de distribución.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { animals } from '../src/features/animals/animals.data.ts'
import { uicnReference } from '../src/features/animals/uicn.ts'

const dir = 'artifacts/distribution'
await mkdir(dir, { recursive: true })
const queue = [...new Set(animals.map(a => uicnReference(a)?.taxon ?? a.scientificName.split(' · ')[0]))]
const rows = process.argv.includes('--refresh') ? {} : JSON.parse(await readFile(`${dir}/observations.json`, 'utf8').catch(() => '{}'))
async function facet(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(url)
    if (response.ok) return response.json()
    if (response.status < 429) throw new Error(`${response.status}: ${url}`)
    await delay(2500 * (attempt + 1))
  }
  throw new Error(url)
}
async function collect() {
  while (queue.length) {
    const taxon = queue.shift()
    const scientificName = taxon === 'Amazona mercenarius' ? 'Amazona mercenaria' : taxon
    const match = await facet(`https://api.gbif.org/v1/species/match?name=${encodeURIComponent(scientificName)}&kingdom=Animalia`)
    if (match.rank !== 'SPECIES' || match.matchType !== 'EXACT') throw new Error(`Revisar ${taxon}: ${JSON.stringify(match)}`)
    const key = match.acceptedUsageKey ?? match.usageKey
    if (rows[taxon]?.key === key && rows[taxon].countries && rows[taxon].regions != null) continue
    const query = new URLSearchParams({ scientificName, hasCoordinate: 'true', hasGeospatialIssue: 'false',
      basisOfRecord: 'HUMAN_OBSERVATION', occurrenceStatus: 'PRESENT', limit: '0', facetLimit: '300' })
    const url = `https://api.gbif.org/v1/occurrence/search?${query}`
    const adw = `https://animaldiversity.org/accounts/${taxon.replace(' ', '_')}/`
    const [world, peru, account] = await Promise.allSettled([
      facet(`${url}&facet=country`),
      facet(`${url}&country=PE&facet=gadmLevel1Gid`),
      fetch(adw).then(r => r.ok ? r.text() : ''),
    ])
    const counts = result => result.value?.facets?.[0]?.counts?.map(c => `${c.name}:${c.count}`).join(' ')
    rows[taxon] = { key, countries: counts(world), regions: counts(peru),
      elevation: account.value?.match(/Range elevation\s*<\/dt>\s*<dd>\s*([^<]+)/)?.[1].trim(),
      source: account.value?.includes('Geographic Range') ? adw : undefined }
    console.log(taxon, rows[taxon].countries?.slice(0, 145), rows[taxon].elevation ?? '')
    await writeFile(`${dir}/observations.json`, JSON.stringify(rows, null, 2))
    await delay(900)
  }
}
await collect()
