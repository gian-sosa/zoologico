import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClaims } from '../server/modules/claims/application/claims.mjs'
import { emptyClaim } from '../shared/claims.mjs'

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
