import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPhotos } from '../server/modules/photos/application/photos.mjs'
import { createClaims } from '../server/modules/claims/application/claims.mjs'
import { emptyClaim } from '../shared/claims.mjs'

test('fotos: conflicto optimista no borra archivos ni confirma una decisión obsoleta', async () => {
  const calls = []
  const photos = createPhotos({
    repository: {
      find: async () => ({ id: 'photo', status: 'pending', deletion_requested: true }),
      change: async (...args) => { calls.push(args); return [] },
      removeObject: async () => { throw new Error('No debe borrar el archivo') },
    },
    membership: async () => true, now: () => 'fixture-time',
  })
  await assert.rejects(photos.moderate('photo', 'approve-delete', { id: 'admin', is_anonymous: false }), error => error.kind === 'conflict')
  assert.equal(calls[0][2], true)
  assert.equal(calls[0][1].last_actor_id, 'admin')
})

test('fotos: solo el propietario solicita eliminación; se conserva el estado para el filtro optimista', async () => {
  const photo = { id: 'photo', owner_id: 'owner', status: 'published' }
  let change
  const photos = createPhotos({ repository: { find: async () => photo, change: async (...args) => { change = args; return [{ id: 'photo' }] } }, membership: async () => false, now: () => 'fixture-time' })
  await assert.rejects(photos.moderate('photo', 'request-delete', { id: 'stranger' }), error => error.kind === 'forbidden')
  assert.deepEqual(await photos.moderate('photo', 'request-delete', { id: 'owner', is_anonymous: true }), { id: 'photo' })
  assert.equal(change[0], photo)
  assert.equal(change[1].deletion_requested, true)
  assert.equal(change[2], false)
})

test('limpieza: reserva cada fila, omite conflictos y elimina Storage antes de los metadatos', async () => {
  const calls = []
  const photos = createPhotos({ repository: {
    incomplete: async cutoff => { calls.push(cutoff); return [{ id: 'stale', object_path: 'object' }, { id: 'conflict' }] },
    change: async photo => photo.id === 'stale' ? [{ id: 'stale' }] : [],
    removeObject: async path => { calls.push(path) }, remove: async id => { calls.push(id) },
  } })
  assert.equal(await photos.cleanup('cutoff'), 2)
  assert.deepEqual(calls, ['cutoff', 'object', 'stale'])
})

test('limpieza: un fallo de Storage conserva el registro deleting recuperable', async () => {
  let deleted = false
  const photos = createPhotos({ repository: {
    incomplete: async () => [{ id: 'stale', object_path: 'object' }], change: async () => [{ id: 'stale' }],
    removeObject: async () => { throw new Error('Storage unavailable') }, remove: async () => { deleted = true },
  } })
  await assert.rejects(photos.cleanup('cutoff'), /Storage unavailable/)
  assert.equal(deleted, false)
})

test('reclamaciones: dos registros concurrentes reutilizan la hoja; otro payload produce conflicto', async () => {
  const details = { ...emptyClaim(), name: 'Persona de prueba', document_number: '12345678', address: 'Dirección de prueba', email: 'persona@example.test', item_description: 'Visita de prueba', detail: 'Detalle de prueba de la reclamación', request: 'Solicito respuesta por escrito', conformity: true }
  const rows = new Map()
  const claims = createClaims({
    repository: {
      async insert(values) {
        if (rows.has(values.submission_key)) throw { code: '23505' }
        const row = { ...values, code: 'LR-fixture', id: 'fixture', created_at: 'fixture-time', provider_actions: '' }
        rows.set(values.submission_key, row)
        return row
      },
      findSubmission: async key => rows.get(key),
    }, hash: value => value, receipt: { send: async () => 'pending' },
  })
  const input = { submission_key: '11111111-1111-4111-8111-111111111111', details }
  const results = await Promise.all([claims.submit(input, {}), claims.submit(input, {})])
  assert.deepEqual(results[0], results[1])
  assert.equal(rows.size, 1)
  await assert.rejects(claims.submit({ ...input, details: { ...details, request: 'Un pedido diferente' } }, {}), error => error.kind === 'conflict')
})

test('reintento de constancias: procesa el lote pendiente sin alterar las hojas', async () => {
  const sent = []
  const claims = createClaims({ repository: { pending: async () => [{ id: 'one' }, { id: 'two' }] }, receipt: { send: async claim => { sent.push(claim.id); return claim.id === 'one' ? 'sent' : 'pending' } } })
  assert.deepEqual(await claims.retryReceipts(), { count: 2, pending: 1 })
  assert.deepEqual(sent, ['one', 'two'])
})
