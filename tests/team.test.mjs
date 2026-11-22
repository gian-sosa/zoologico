import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importTs } from './helpers/import-ts.mjs'

const team = await importTs(new URL('../src/modules/team/infrastructure/team.store.ts', import.meta.url), {
  '../../../shared/supabase': 'data:text/javascript,export const getSupabase=()=>globalThis.__teamClient',
  '../../../shared/image': 'data:text/javascript,export const fileToCompressedWebP=async f=>f',
})
const draft = { nombre: ' Nombre ', biografia: ' Biografía ', ocupacion: ' Ocupación ', foto_path: 'foto.webp' }

test('Nosotros: carga todos los perfiles más allá del límite de una página', async () => {
  const rows = Array.from({ length: 205 }, (_, id) => ({ id: String(id) }))
  globalThis.__teamClient = { from: table => {
    assert.equal(table, 'nosotros')
    return { select() { return this }, order() { return this }, async range(start, end) { return { data: rows.slice(start, end + 1), error: null } } }
  } }
  assert.deepEqual(await team.listTeam(), rows)
})

test('Nosotros: fallo de lectura no se transforma en equipo vacío', async () => {
  globalThis.__teamClient = { from: () => ({ select() { return this }, order() { return this }, async range() { return { data: null, error: { code: '42501' } } } }) }
  await assert.rejects(team.listTeam(), /No se pudo cargar/)
})

test('Nosotros: reintentar el alta reutiliza el mismo ID y normaliza los campos', async () => {
  const rows = new Map()
  globalThis.__teamClient = { from: () => ({
    upsert(row) { rows.set(row.id, row); return this },
    select() { return this },
    async single() { return { data: rows.get('stable-id'), error: null } },
  }) }
  await team.saveTeamMember('stable-id', draft, false)
  const saved = await team.saveTeamMember('stable-id', draft, false)
  assert.equal(rows.size, 1)
  assert.equal(saved.nombre, 'Nombre')
  assert.equal(saved.biografia, 'Biografía')
  assert.equal(saved.ocupacion, 'Ocupación')
})

test('Nosotros: editar o eliminar sin autorización no comunica éxito ni borra fotos', async () => {
  const query = { update() { return this }, delete() { return this }, eq() { return this }, select() { return this }, single: async () => ({ data: null, error: { code: 'PGRST116' } }), then(resolve) { return Promise.resolve({ data: [], error: null }).then(resolve) } }
  globalThis.__teamClient = { from: () => query }
  await assert.rejects(team.saveTeamMember('id', draft, true), /No se pudo confirmar/)
  await assert.rejects(team.deleteTeamMember('id'), /No se pudo eliminar/)
})

test('Nosotros: no publica perfiles incompletos', async () => {
  globalThis.__teamClient = { from: () => { throw new Error('No debe escribir') } }
  for (const field of ['nombre', 'biografia', 'ocupacion', 'foto_path']) {
    await assert.rejects(team.saveTeamMember('id', { ...draft, [field]: '' }, false), /Completa/)
  }
})
