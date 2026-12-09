import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const actor = '00000000-0000-4000-8000-000000000025'
const catalogMigration = '20261027200802_fauna_cms.sql'
const maintenanceMigration = '20261030064105_species_maintenance_status.sql'
const readCatalog = 'select public.zoo_catalog_read($1) as catalog'
const publicSpecies = 'prueba-c5-publicada'
const draftSpecies = 'prueba-c5-borrador'
const archivedSpecies = 'prueba-c5-archivada'
const enclosureId = 'recinto-c5-prueba'

async function installCatalog(db) {
  // Prerrequisitos mínimos de Supabase; las tablas, reglas y RPC son las de las migraciones.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create schema private;
    grant usage on schema private to service_role;
    create schema storage;
    create table storage.buckets (
      id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  `)
  await db.query('insert into auth.users (id) values ($1)', [actor])
  for (const file of [catalogMigration, maintenanceMigration]) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'))
  }
}

async function asRole(db, role, run) {
  assert.ok(['anon', 'authenticated', 'service_role'].includes(role))
  await db.exec(`set role ${role}`)
  try {
    return await run()
  } finally {
    await db.exec('reset role')
  }
}

function enclosure(status) {
  return {
    id: enclosureId, n: 42, name: 'Recinto de datos sintéticos C5',
    position: [910, 320], status, publicNotice: 'Mensaje sintético del recinto',
  }
}

function species(slug, publication, visitStatus = 'available') {
  return {
    slug, publication, visitStatus, publicNotice: 'Mensaje sintético de la ficha',
    profile: { slug, name: slug }, enclosureIds: [enclosureId],
  }
}

function mutate(db, action, record, expected) {
  return db.query('select public.zoo_catalog_change($1, $2::jsonb, $3, $4::uuid)',
    [action, JSON.stringify(record), expected, actor])
}

async function readVisibility(db, role) {
  return asRole(db, role, async () => {
    const { rows: fichas } = await db.query('select slug, publication from public.zoo_species order by slug')
    const { rows: links } = await db.query(
      'select species_slug, enclosure_id from public.zoo_species_enclosures order by species_slug, enclosure_id')
    const { rows: enclosures } = await db.query(
      'select id, number, status, public_notice from public.zoo_enclosures order by number')
    return { fichas, links, enclosures }
  })
}

test('C5-CA3: PostgreSQL local filtra fichas y asociaciones por publicación y conserva el estado del recinto', async () => {
  const db = new PGlite()
  try {
    await installCatalog(db)
    await asRole(db, 'service_role', async () => {
      await mutate(db, 'enclosure-save', enclosure('open'), 0)
      await mutate(db, 'species-save', species(publicSpecies, 'published', 'maintenance'), 0)
      await mutate(db, 'species-save', species(draftSpecies, 'draft'), 0)
      await mutate(db, 'species-save', species(archivedSpecies, 'archived'), 0)
    })

    const expectedPublic = {
      fichas: [{ slug: publicSpecies, publication: 'published' }],
      links: [{ species_slug: publicSpecies, enclosure_id: enclosureId }],
      enclosures: [{
        id: enclosureId, number: 42, status: 'open', public_notice: 'Mensaje sintético del recinto',
      }],
    }
    for (const role of ['anon', 'authenticated']) {
      assert.deepEqual(await readVisibility(db, role), expectedPublic)
    }
    await asRole(db, 'service_role', async () => {
      const snapshot = async (admin) => (await db.query(readCatalog, [admin])).rows[0].catalog
      const publicCatalog = await snapshot(false)
      assert.deepEqual(publicCatalog.species.map(({ slug, visitStatus, enclosureIds }) => ({
        slug, visitStatus, enclosureIds,
      })), [{ slug: publicSpecies, visitStatus: 'maintenance', enclosureIds: [enclosureId] }])
      assert.deepEqual(publicCatalog.enclosures[0].position, [910, 320])
      const adminCatalog = await snapshot(true)
      assert.deepEqual(adminCatalog.species.map(({ slug, publication }) => ({ slug, publication })), [
        { slug: archivedSpecies, publication: 'archived' },
        { slug: draftSpecies, publication: 'draft' },
        { slug: publicSpecies, publication: 'published' },
      ])

      // Se usa el ciclo permitido por la API de confianza: promover uno y archivar el otro.
      await mutate(db, 'species-save', species(draftSpecies, 'published'), 1)
      await mutate(db, 'species-save', species(publicSpecies, 'archived', 'maintenance'), 1)
      await mutate(db, 'enclosure-save', enclosure('maintenance'), 1)
      const after = await snapshot(false)
      assert.deepEqual(after.species.map(({ slug, version, enclosureIds }) => ({ slug, version, enclosureIds })), [
        { slug: draftSpecies, version: 2, enclosureIds: [enclosureId] },
      ])
      assert.deepEqual(after.enclosures.map(({ id, status, version }) => ({ id, status, version })), [
        { id: enclosureId, status: 'maintenance', version: 2 },
      ])
    })
    const expectedAfter = {
      fichas: [{ slug: draftSpecies, publication: 'published' }],
      links: [{ species_slug: draftSpecies, enclosure_id: enclosureId }],
      enclosures: [{ ...expectedPublic.enclosures[0], status: 'maintenance' }],
    }
    for (const role of ['anon', 'authenticated']) {
      assert.deepEqual(await readVisibility(db, role), expectedAfter)
    }
  } finally {
    await db.close()
  }
})
