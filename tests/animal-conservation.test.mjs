import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { animals, getAnimal } from '../src/features/animals/animals.data.ts'
import { conservationFields, conservationReviews, CONSERVATION_REVIEW_DATE } from '../src/features/animals/conservation.data.ts'
import { seedCatalog } from '../src/modules/catalog/domain/catalog.seed.ts'
import { validateSpecies } from '../shared/fauna.mjs'

test('conservación: revisión explícita de las 57 fichas, sin pendientes genéricos', () => {
  assert.deepEqual(Object.keys(conservationReviews).sort(), animals.map(a => a.slug).sort())
  assert.match(CONSERVATION_REVIEW_DATE, /^\d{4}-\d{2}-\d{2}$/)
  for (const animal of animals) {
    const fields = conservationFields(animal.slug)
    assert.deepEqual(fields, { conservationStatus: animal.conservationStatus, statusLevel: animal.statusLevel })
    assert.doesNotMatch(animal.conservationStatus, /Pendiente de revisión|Por confirmar según la especie/)
    assert.ok(animal.conservationStatus.length <= 250)
    assert.deepEqual(Object.keys(fields).sort(), ['conservationStatus', 'statusLevel'])
  }
})

test('conservación: toda categoría UICN tiene evaluación global, taxón, año y enlace verificable', () => {
  const categories = { LC: 'estable', NT: 'casi-amenazado', VU: 'vulnerable', EN: 'peligro' }
  for (const [slug, review] of Object.entries(conservationReviews)) {
    if (!(review.category in categories)) continue
    const animal = getAnimal(slug)
    assert.match(review.sourceUrl, /^https:\/\/www\.iucnredlist\.org\/species\/\d+\/\d+$/)
    assert.ok(Number.isInteger(review.publishedYear) && review.publishedYear >= 2011 && review.publishedYear <= Number(CONSERVATION_REVIEW_DATE.slice(0, 4)))
    assert.equal(animal.statusLevel, categories[review.category])
    assert.ok(animal.conservationStatus.includes(`${review.category} · UICN global`))
    if (['sajino', 'huallata', 'pavo-real-albino'].includes(slug)) assert.ok(review.note)
    else assert.equal(review.taxon, animal.scientificName)
  }
})

test('conservación: no confunde categorías NT, VU y EN ni usa evaluaciones antiguas de la pacarana o el loro harinoso', () => {
  for (const slug of ['otorongo', 'margay']) assert.equal(conservationReviews[slug].category, 'NT')
  for (const slug of ['oso-de-anteojos', 'guacamayo-militaris']) assert.equal(conservationReviews[slug].category, 'VU')
  assert.equal(conservationReviews['pava-carunculada'].category, 'EN')
  for (const slug of ['pacarana', 'loro-harinoso']) assert.equal(conservationReviews[slug].category, 'LC')
  assert.equal(conservationReviews['loro-harinoso'].publishedYear, 2022)
  assert.equal(conservationReviews['condor-real'].publishedYear, 2023)
  assert.equal(conservationReviews.avestruz.publishedYear, 2025)
})

test('conservación: nombres ambiguos no reciben categorías UICN ni se confunden con DD o NE', () => {
  const unresolved = Object.entries(conservationReviews).filter(([, r]) => r.category === 'unidentified')
  assert.equal(unresolved.length, 22)
  for (const [slug, review] of unresolved) {
    const animal = getAnimal(slug)
    assert.equal(animal.statusLevel, 'sin-determinar')
    assert.match(animal.conservationStatus, /^Sin categoría asignada: especies? por identificar$/)
    assert.ok(!('sourceUrl' in review))
    assert.match(review.note, /registro del parque/)
    assert.doesNotMatch(animal.conservationStatus, /UICN|Datos insuficientes|No evaluad/)
    assert.match(animal.scientificName, /sp\.|por confirmar|pendiente/)
  }
  assert.equal(conservationFields('especie-nueva').statusLevel, 'sin-determinar')
})

test('conservación: domesticación y variedad blanca no se convierten en categorías de amenaza propias', () => {
  assert.equal(getAnimal('alpaca').statusLevel, 'domestico')
  assert.equal(conservationReviews.alpaca.category, 'domestic')
  assert.equal(new URL(conservationReviews.alpaca.sourceUrl).hostname, 'agrovoc.fao.org')
  assert.equal(conservationReviews['pavo-real-albino'].sourceUrl, conservationReviews['pavo-real'].sourceUrl)
  assert.equal(getAnimal('pavo-real-albino').conservationStatus, getAnimal('pavo-real').conservationStatus)
  assert.match(getAnimal('pavo-real-albino').identificationNote, /no demuestra albinismo/)
})

test('conservación: el CMS conserva las categorías nuevas al validar y guardar', () => {
  for (const record of seedCatalog.species) {
    const checked = validateSpecies(record)
    assert.equal(checked.profile.conservationStatus, record.profile.conservationStatus)
    assert.equal(checked.profile.statusLevel, record.profile.statusLevel)
  }
  const record = seedCatalog.species.find(r => r.slug === 'margay')
  assert.equal(validateSpecies(record).profile.statusLevel, 'casi-amenazado')
  assert.throws(() => validateSpecies({ ...record, profile: { ...record.profile, statusLevel: 'inventado' } }))
})

test('conservación: la actualización SQL coincide con las 57 fichas y sus fuentes', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261118030332_fauna_conservation_review.sql', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const literal = value => value == null ? 'null' : `'${value.replaceAll("'", "''")}'`
  const expectedRows = animals.map(a => `  (${[a.slug, a.scientificName, a.conservationStatus, a.statusLevel, conservationReviews[a.slug].sourceUrl ?? null].map(literal).join(', ')})`).join(',\n')
  assert.ok(sql.includes(expectedRows))
  assert.equal((sql.match(/^  \('/gm) ?? []).length, 57)
  assert.ok(sql.includes(`'reviewedAt', '${CONSERVATION_REVIEW_DATE}'`))
  assert.match(sql, /r\.scientific_name = s\.profile->>'scientificName'/)
  assert.match(sql, /s\.version = c\.version and s\.profile = c\.profile/)
  assert.match(sql, /set profile = c\.next_profile, version = s\.version \+ 1/)
  assert.match(sql, /insert into private\.zoo_catalog_audit/)
  assert.doesNotMatch(sql, /\b(?:delete|truncate|alter|drop|grant|revoke)\b/i)
})
