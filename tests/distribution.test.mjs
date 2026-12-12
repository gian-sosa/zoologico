import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { distributionFor, territories } from '../src/features/animals/distribution.ts'
import { seedCatalog } from '../src/modules/catalog/domain/catalog.seed.ts'
import { validateSpecies } from '../shared/fauna.mjs'

const parrot = seedCatalog.species.find(record => record.slug === 'loro-andino')
const data = distributionFor(parrot.profile)
const validated = distribution => validateSpecies({ ...parrot, profile: { ...parrot.profile, distribution } }).profile.distribution

test('atlas: territorios únicos con geometría y mapas válidos para todo el catálogo', async () => {
  for (const [layer, file] of [['countries', 'countries'], ['regions', 'peru']]) {
    const shapes = JSON.parse(await readFile(new URL(`../public/geography/${file}.json`, import.meta.url), 'utf8'))
    assert.deepEqual(shapes.features.map(f => f.properties.code).sort(), Object.keys(territories[layer]).sort())
    assert.ok(shapes.features.every(f => f.geometry.coordinates.length && ['Polygon', 'MultiPolygon'].includes(f.geometry.type)))
  }
  for (const record of seedCatalog.species) {
    const distribution = distributionFor(record.profile)
    assert.ok(distribution?.countries.length, record.slug)
    assert.match(distribution.sourceUrl, /gbif\.org\/occurrence\/search\?taxon_key=\d+/)
    assert.deepEqual(validateSpecies({ ...record, profile: { ...record.profile, distribution } }).profile.distribution, distribution)
  }
  assert.deepEqual(data.countries, ['PE', 'BO', 'AR'])
  assert.ok(data.regions.includes('PE-AYA'))
  assert.equal(distributionFor({ ...parrot.profile, scientificName: 'Otra especie' }), null)
})

test('atlas: las ediciones y la eliminación explícita prevalecen sobre los datos precargados', () => {
  const edited = { ...data, altitudeMin: 0, altitudeMax: 500 }
  assert.deepEqual(distributionFor({ ...parrot.profile, distribution: validated(edited) }), edited)
  assert.equal(distributionFor({ ...parrot.profile, distribution: validated(null) }), null)
  assert.equal(validateSpecies(parrot).profile.distribution, undefined)
})

test('atlas: rechaza códigos, combinaciones, altitudes y enlaces inválidos del editor', () => {
  for (const invalid of [
    { countries: ['XX'] }, { countries: ['PE', 'PE'] }, { countries: ['BO'] }, { regions: ['PE-XXX'] },
    { countries: [] }, { altitudeMin: 500, altitudeMax: 1 }, { altitudeMin: 3.5 }, { altitudeMax: 9999 },
    { sourceUrl: '' }, { sourceUrl: 'javascript:alert(1)' }, { regionalSourceUrl: 'https://user:pass@example.org/' },
  ]) assert.throws(() => validated({ ...data, ...invalid }))
})
