import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { backend } from '../server/app/bootstrap.mjs'
const handler = backend.routes.get('/api/tariffs')

async function request(body, { token = true, member = true, expired = false, deniedByRls = false } = {}) {
  const previous = { fetch: globalThis.fetch, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY }
  process.env.SUPABASE_URL = 'https://tariffs.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture-private'
  const writes = []
  globalThis.fetch = async (url, init) => {
    const path = new URL(url).pathname
    if (path.endsWith('/user')) return expired ? Response.json({ message: 'expired' }, { status: 401 }) : Response.json({ id: 'fixture-user', is_anonymous: false })
    if (path.endsWith('/photo_admins')) return Response.json(member ? { user_id: 'fixture-user' } : null)
    writes.push({ path, method: init.method, authorization: new Headers(init.headers).get('authorization'), body: init.body, search: new URL(url).search })
    return deniedByRls ? Response.json({ code: '42501' }, { status: 403 }) : new Response(null, { status: 204 })
  }
  const req = Readable.from([Buffer.from(JSON.stringify(body))])
  Object.assign(req, { method: 'POST', url: '/api/tariffs', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer fixture-user-token' } : {}) } })
  const res = { statusCode: 200, setHeader() {}, status(code) { this.statusCode = code; return this }, json(body) { this.body = body; return this } }
  try { await handler(req, res); return { ...res, writes } }
  finally {
    globalThis.fetch = previous.fetch
    for (const [key, value] of [['SUPABASE_URL', previous.url], ['SUPABASE_SERVICE_ROLE_KEY', previous.key]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value
    }
  }
}
test('tarifas: sesión verificada, membresía y RLS del usuario para guardar/restablecer', async () => {
  const body = { action: 'save', id: 'adulto', price: 8 }
  assert.equal((await request(body, { token: false })).statusCode, 401)
  assert.equal((await request(body, { expired: true })).statusCode, 401)
  const denied = await request(body, { member: false })
  assert.equal(denied.statusCode, 403)
  assert.equal(denied.writes.length, 0)
  const saved = await request(body)
  assert.equal(saved.statusCode, 200)
  assert.deepEqual(JSON.parse(saved.writes[0].body), { id: 'adulto', price: 8 })
  assert.equal(saved.writes[0].authorization, 'Bearer fixture-user-token')
  assert.equal((await request(body, { deniedByRls: true })).statusCode, 403)
  const reset = await request({ action: 'reset', ids: ['park-auto', 'park-moto'] })
  assert.equal(reset.statusCode, 200)
  assert.equal(reset.writes[0].method, 'DELETE')
  assert.equal(reset.writes[0].authorization, 'Bearer fixture-user-token')
  assert.match(reset.writes[0].search, /park-auto/)
})
test('tarifas: rechaza precios no numéricos, negativos, excesivos e identificadores ajenos', async () => {
  for (const body of [{ action: 'save', id: 'adulto', price: '' }, { action: 'save', id: 'adulto', price: -1 }, { action: 'save', id: 'adulto', price: 1000 }, { action: 'save', id: 'otro', price: 0 }, { action: 'reset', ids: ['otro'] }]) {
    const result = await request(body)
    assert.equal(result.statusCode, 400)
    assert.equal(result.writes.length, 0)
  }
  assert.equal((await request({ action: 'save', id: 'ninos', price: 0 })).statusCode, 200)
})

test('tarifas: guarda ingreso y parqueo en una sola escritura con el JWT del administrador', async () => {
  const tariffs = [{ id: 'adulto', price: 7.25 }, { id: 'park-auto', price: 4.5 }]
  const result = await request({ action: 'save-many', tariffs })
  assert.equal(result.statusCode, 200)
  assert.deepEqual(result.body, { ok: true })
  assert.equal(result.writes.length, 1)
  assert.deepEqual(JSON.parse(result.writes[0].body), tariffs)
  assert.equal(result.writes[0].authorization, 'Bearer fixture-user-token')
  assert.equal(result.writes[0].method, 'POST')
  assert.match(result.writes[0].search, /on_conflict=id/)
  const denied = await request({ action: 'save-many', tariffs }, { member: false })
  assert.equal(denied.statusCode, 403)
  assert.equal(denied.writes.length, 0)
  assert.equal((await request({ action: 'save-many', tariffs }, { deniedByRls: true })).statusCode, 403)
})

test('tarifas: valida el lote completo antes de escribir y rechaza duplicados y fracciones de céntimo', async () => {
  for (const tariffs of [[], null, [null], [{ id: 'adulto', price: 5 }, { id: 'otro', price: 2 }],
    [{ id: 'adulto', price: 5 }, { id: 'adulto', price: 7 }], [{ id: 'ninos', price: 1.005 }],
    [{ id: 'adulto', price: '7' }], Array.from({ length: 7 }, () => ({ id: 'adulto', price: 7 }))]) {
    const result = await request({ action: 'save-many', tariffs })
    assert.equal(result.statusCode, 400)
    assert.equal(result.writes.length, 0)
  }
  assert.equal((await request({ action: 'save', id: 'adulto', price: 1.005 })).statusCode, 400)
})
