import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import handler from '../api/index.mjs'

async function request(url, method, body = '') {
  const req = Readable.from(body ? [Buffer.from(body)] : [])
  Object.assign(req, { url, method, headers: {} })
  const res = { statusCode: 200, headers: {}, setHeader(key, value) { this.headers[key] = value }, status(code) { this.statusCode = code; return this }, json(body) { this.body = JSON.parse(JSON.stringify(body)); return this } }
  await handler(req, res)
  return res
}

test('contratos: métodos y cuerpos de error previos, también a través de los rewrites', async () => {
  const contracts = {
    fauna: 'GET, POST',
    'fauna-media': 'POST',
    documents: 'POST, DELETE',
    claims: 'GET, POST',
    tariffs: 'POST',
    staff: 'GET, POST, DELETE',
    'staff-access': 'POST',
  }
  for (const [endpoint, allow] of Object.entries(contracts)) {
    for (const url of [`/api/${endpoint}`, `/api/index?__route=${endpoint}`]) {
      const res = await request(url, 'PUT')
      assert.equal(res.statusCode, 405, url)
      assert.equal(res.headers.Allow, allow, url)
      assert.equal(res.headers['Cache-Control'], 'no-store', url)
      assert.deepEqual(res.body, { error: 'Método no permitido.' }, url)
    }
  }
  assert.equal((await request('/api/no-existe', 'GET')).statusCode, 404)
  // Parámetros del visitante no cambian el módulo de una ruta pública.
  assert.equal((await request('/api/documents?__route=claims', 'GET')).statusCode, 405)
  assert.equal((await request('/api/photos', 'POST')).statusCode, 404)
})

test('contratos: configuración ausente falla cerrada, sin realizar peticiones externas', async () => {
  const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY']
  const old = keys.map(key => process.env[key])
  const fetch = globalThis.fetch
  for (const key of keys) delete process.env[key]
  globalThis.fetch = () => { throw new Error('No debe acceder a servicios externos') }
  try {
    for (const [endpoint, method] of [
      ['fauna', 'GET'],
      ['fauna-media', 'POST'],
      ['documents', 'POST'],
      ['claims', 'POST'],
      ['tariffs', 'POST'],
      ['staff', 'GET'],
      ['staff-access', 'POST'],
    ]) {
      const res = await request(`/api/${endpoint}`, method)
      assert.equal(res.statusCode, 503, endpoint)
      assert.ok(res.body.error)
    }
    const settings = await request('/api/claims', 'GET')
    assert.equal(settings.statusCode, 200)
    assert.equal(settings.body.ready, false)
    assert.deepEqual(Object.keys(settings.body).sort(), ['provider', 'ready'])
  } finally {
    globalThis.fetch = fetch
    keys.forEach((key, i) => { if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i] })
  }
})
