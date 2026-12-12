import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { animals, getAnimal } from '../src/features/animals/animals.data.ts'
import { UICN_REFERENCES } from '../src/features/animals/uicn.references.ts'

const sql = await readFile(new URL('../supabase/migrations/20261212031726_fauna_educational_profiles.sql', import.meta.url), 'utf8')
const patches = JSON.parse(sql.match(/\$education\$\s*([\s\S]*?)\s*\$education\$/)[1])
const affectedSlugs = [...new Set(patches.map(p => p.slug))]

test('fichas educativas: describen animales, no tareas pendientes del catálogo', () => {
  for (const animal of animals) {
    const copy = JSON.stringify({
      description: animal.description, tagline: animal.tagline, stats: animal.stats,
      habitat: animal.habitat, diet: animal.diet, facts: animal.facts, quiz: animal.quiz,
    })
    assert.doesNotMatch(copy, /croquis|pendiente|por confirmar|debe confirmarse|requiere confirmación|registro institucional|color del navbar|tipografía/i, animal.slug)
  }
  for (const slug of affectedSlugs) {
    const animal = getAnimal(slug)
    assert.match(animal.identificationNote, /^Referencia educativa:/)
    if (UICN_REFERENCES[slug]) assert.ok(animal.identificationNote.includes(UICN_REFERENCES[slug].taxon), slug)
  }
  const loro = getAnimal('loro-andino')
  assert.match(loro.description, /Perú y Bolivia/)
  assert.deepEqual(loro.diet, ['Semillas', 'Frutos', 'Brotes'])
  assert.ok(loro.facts.some(f => f.detail.includes('4 000 metros')))
})

test('migración educativa: preserva personalizaciones, fotos y estados; registra cambios y es idempotente', async () => {
  const db = new PGlite()
  try {
    await db.exec(`create schema private;
      create table public.zoo_species(slug text primary key, profile jsonb, version integer, publication text, visit_status text);
      create table private.zoo_catalog_audit(actor_id uuid, action text, entity_key text, before_data jsonb, after_data jsonb);`)
    for (const slug of affectedSlugs) {
      const original = { ...getAnimal(slug) }
      for (const patch of patches.filter(p => p.slug === slug)) original[patch.field] = patch.previous
      original.heroImage = '/foto-personalizada.webp'
      original.soundFile = '/audio-personalizado.mp3'
      if (slug === 'guaman') original.description = 'Descripción revisada por el personal del parque.'
      await db.query(`insert into public.zoo_species values ($1, $2, 5, 'draft', 'maintenance')`, [slug, JSON.stringify(original)])
    }
    const first = await db.query(sql)
    assert.equal(Number(first.rows[0].updated_species), affectedSlugs.length)
    const { rows } = await db.query('select * from public.zoo_species')
    for (const row of rows) {
      assert.equal(row.profile.heroImage, '/foto-personalizada.webp')
      assert.equal(row.profile.soundFile, '/audio-personalizado.mp3')
      assert.equal(row.publication, 'draft')
      assert.equal(row.visit_status, 'maintenance')
      assert.equal(row.version, 6)
      for (const patch of patches.filter(p => p.slug === row.slug)) {
        assert.deepEqual(row.profile[patch.field], row.slug === 'guaman' && patch.field === 'description'
          ? 'Descripción revisada por el personal del parque.' : patch.replacement)
      }
    }
    const second = await db.query(sql)
    assert.equal(Number(second.rows[0].updated_species), 0)
    const audit = await db.query('select * from private.zoo_catalog_audit')
    assert.equal(audit.rows.length, affectedSlugs.length)
    assert.ok(audit.rows.every(r => r.before_data.version === 5 && r.after_data.version === 6))
  } finally {
    await db.close()
  }
})
