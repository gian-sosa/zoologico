import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importTs } from './helpers/import-ts.mjs'

const stub = `data:text/javascript,export const getSupabase=()=>globalThis.__auditStoreClient`
const overrides = { '../../shared/supabase': stub }
const requests = await importTs(new URL('../src/features/requests/requests.store.ts', import.meta.url), overrides)
const prices = await importTs(new URL('../src/features/tickets/prices.store.ts', import.meta.url), {
  ...overrides, './tickets.config': new URL('../src/features/tickets/tickets.config.ts', import.meta.url).href,
})

test('solicitudes: alcanza registros posteriores a 200 y devuelve un conteo independiente', async () => {
  const rows = Array.from({ length: 255 }, (_, index) => ({ id: String(index) }))
  const order = []
  globalThis.__auditStoreClient = { from: () => ({
    select(value, options) { assert.equal(value, '*'); assert.equal(options.count, 'exact'); return this },
    eq(column, value) { assert.equal(column, 'submission_status'); assert.equal(value, 'received'); return this },
    order(column) { order.push(column); return this },
    async range(start, end) { return { data: rows.slice(start, end + 1), count: rows.length, error: null } },
  }) }
  const first = await requests.listRequests(0)
  const last = await requests.listRequests(5)
  assert.equal(first.requests.length, 50)
  assert.equal(first.total, 255)
  assert.equal(first.hasMore, true)
  assert.equal(last.requests[0].id, '250')
  assert.equal(last.requests.length, 5)
  assert.equal(last.hasMore, false)
  assert.deepEqual(order, ['createdAt', 'id', 'createdAt', 'id'])
})

test('solicitudes: propaga fallos de lectura, no los presenta como bandeja vacía', async () => {
  globalThis.__auditStoreClient = { from: () => ({ select() { return this }, eq() { return this }, order() { return this }, async range() { return { data: null, count: null, error: new Error('Lectura fallida') } } }) }
  await assert.rejects(requests.listRequests(), /Lectura fallida/)
})

test('borrado de documentos: usa solo los IDs seleccionados y no recarga por elemento', async () => {
  globalThis.__auditStoreClient = { auth: { getSession: async () => ({ data: { session: { access_token: 'test-not-a-real-token' } }, error: null }) }, from: () => { throw new Error('No debe consultar listas al borrar') } }
  const before = globalThis.fetch
  const calls = []
  globalThis.fetch = async url => { calls.push(url); return new Response('{}', { status: url.includes('fallido') ? 500 : 200 }) }
  try {
    const result = await requests.clearRequests(['uno', 'fallido', 'uno', 'tres'])
    assert.deepEqual(result, { succeeded: ['uno', 'tres'], failed: ['fallido'] })
    assert.equal(calls.length, 3)
    assert.ok(calls.every(url => url.startsWith('/api/documents?id=')))
  } finally { globalThis.fetch = before }
})

test('tarifas: un fallo de actualización conserva los últimos valores disponibles', async () => {
  globalThis.__auditStoreClient = { from: () => ({ select: async () => ({ data: [{ id: 'adulto', price: 8 }], error: null }) }) }
  await prices.refreshPrices()
  assert.equal(prices.getTicketTypes().find(({ id }) => id === 'adulto').price, 8)
  globalThis.__auditStoreClient = { from: () => ({ select: async () => ({ data: null, error: new Error('Sin conexión') }) }) }
  await assert.rejects(prices.refreshPrices(), /Sin conexión/)
  assert.equal(prices.getTicketTypes().find(({ id }) => id === 'adulto').price, 8)
})

test('tarifas: escrituras por API con sesión; no cambia la caché tras un fallo', async () => {
  globalThis.__auditStoreClient = { auth: { getSession: async () => ({ data: { session: { access_token: 'fixture-token' } }, error: null }) }, from: () => { throw new Error('No escribir desde el navegador') } }
  const before = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return Response.json({ ok: true }) }
  try {
    await prices.savePriceOverride('adulto', 9)
    assert.equal(calls[0].url, '/api/tariffs')
    assert.equal(calls[0].init.headers.Authorization, 'Bearer fixture-token')
    assert.deepEqual(JSON.parse(calls[0].init.body), { action: 'save', id: 'adulto', price: 9 })
    assert.equal(prices.getTicketTypes().find(t => t.id === 'adulto').price, 9)
    globalThis.fetch = async () => Response.json({ error: 'Rechazado' }, { status: 403 })
    await assert.rejects(prices.savePriceOverride('adulto', 0), /Rechazado/)
    assert.equal(prices.getTicketTypes().find(t => t.id === 'adulto').price, 9)
  } finally { globalThis.fetch = before }
})

test('tarifas: una lectura anterior no sobrescribe un lote recién guardado', async () => {
  const read = Promise.withResolvers()
  globalThis.__auditStoreClient = {
    auth: { getSession: async () => ({ data: { session: { access_token: 'fixture-token' } }, error: null }) },
    from: () => ({ select: () => read.promise }),
  }
  const before = globalThis.fetch
  const calls = []
  globalThis.fetch = async (_url, init) => { calls.push(JSON.parse(init.body)); return Response.json({ ok: true }) }
  try {
    const pending = prices.refreshPrices()
    assert.equal(prices.refreshPrices(), pending, 'Las lecturas concurrentes comparten petición')
    await prices.saveTariffOverrides([{ id: 'adulto', price: 12 }, { id: 'park-auto', price: 5 }])
    read.resolve({ data: [{ id: 'adulto', price: 6 }], error: null })
    await pending
    assert.equal(prices.getTicketTypes().find(t => t.id === 'adulto').price, 12)
    assert.equal(prices.getParkingTypes().find(t => t.id === 'park-auto').price, 5)
    assert.equal(calls.length, 1)
    globalThis.fetch = async () => Response.json({ error: 'Sin permisos' }, { status: 403 })
    await assert.rejects(prices.saveTariffOverrides([{ id: 'adulto', price: 0 }]), /Sin permisos/)
    assert.equal(prices.getTicketTypes().find(t => t.id === 'adulto').price, 12)
  } finally { globalThis.fetch = before }
})

test('tarifas: restablece las seis categorías juntas sin depender de otra lectura de red', async () => {
  globalThis.__auditStoreClient = {
    auth: { getSession: async () => ({ data: { session: { access_token: 'fixture-token' } }, error: null }) },
    from: () => { throw new Error('No debe leer después de confirmar el restablecimiento') },
  }
  const before = globalThis.fetch
  const calls = []
  globalThis.fetch = async (_url, init) => { calls.push(JSON.parse(init.body)); return Response.json({ ok: true }) }
  try {
    await prices.resetTariffOverrides()
    assert.equal(calls.length, 1)
    assert.equal(calls[0].action, 'reset')
    assert.equal(new Set(calls[0].ids).size, 6)
    assert.equal(prices.getTicketTypes().find(t => t.id === 'adulto').price, 6)
    assert.equal(prices.getParkingTypes().find(t => t.id === 'park-auto').price, 4)
  } finally { globalThis.fetch = before }
})
