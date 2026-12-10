// C11-CA3/CA4: composición, controladores y repositorio reales, con I/O sintético.
// No se verifica una CDN ni un servicio remoto mediante este contrato.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createBackend } from '../server/app/bootstrap.mjs'
import { failure } from '../server/core/errors/failure.mjs'

const policy = 'public, max-age=0, s-maxage=60'
const staff = { id: 'fixture-admin', email: 'admin@unsch.edu.pe', email_confirmed_at: '2026-01-01T00:00:00Z',
  app_metadata: { provider: 'google' }, is_anonymous: false }
const member = { user_id: staff.id, email: staff.email, role: 'administrador_general' }
const token = { authorization: 'Bearer fixture' }

function fixture({ readError, writeError, ready = true } = {}) {
  const operations = { reads: [], changes: [], uploads: [], tariffs: [] }
  const published = { species: [{ slug: 'alpaca', publication: 'published' }], enclosures: [] }
  const internal = { ...published, species: [...published.species, { slug: 'borrador-local', publication: 'draft' }] }
  const table = {
    select() { return table },
    eq() { return table },
    maybeSingle: async () => ({ data: member }),
    order() { return table },
    limit: async () => ({ data: [] }),
    upsert: async values => { operations.tariffs.push(values); return { data: null } },
  }
  const db = {
    from: () => table,
    rpc: async (name, payload) => {
      if (name === 'zoo_catalog_read') {
        operations.reads.push(payload)
        return { data: payload.p_admin ? internal : published, error: readError }
      }
      assert.equal(name, 'zoo_catalog_change')
      operations.changes.push(payload)
      return { error: writeError }
    },
    storage: { from(bucket) {
      assert.equal(bucket, 'species-media')
      return {
        upload: async (path, bytes, options) => { operations.uploads.push({ path, bytes, options }); return {} },
        getPublicUrl: path => ({ data: { publicUrl: 'https://fixture.supabase.co/storage/v1/object/public/species-media/' + path } }),
      }
    } },
  }
  const identify = authorization => {
    if (!authorization) throw failure('unauthenticated', 'Sesión requerida.')
    if (authorization !== token.authorization) throw failure('forbidden', 'Rol no autorizado.')
    return staff
  }
  const { handle } = createBackend({ client: () => ready ? db : null, identity: () => ({
    user: async authorization => identify(authorization),
    catalogAdmin: async authorization => identify(authorization).id,
    membership: async () => member,
  }) })
  return { handle, operations, published, internal }
}

async function request(handle, url, { method = 'GET', headers = {}, body } = {}) {
  const bytes = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
  const req = Readable.from(bytes)
  Object.assign(req, { url, method, headers })
  const res = {
    statusCode: 200, headers: new Map(),
    status(code) { this.statusCode = code; return this },
    setHeader(key, value) { this.headers.set(key.toLowerCase(), value) },
    json(data) { this.data = JSON.parse(JSON.stringify(data)); return this },
  }
  await handle(req, res)
  return res
}

const cache = response => response.headers.get('cache-control')
const privateResponse = (response, status) => {
  if (status !== undefined) assert.equal(response.statusCode, status)
  assert.equal(cache(response), 'no-store')
}

test('C11-CA3: catálogo público canónico con s-maxage=60, directo y rewrite de Vercel', async () => {
  const { handle, operations, published } = fixture()
  for (const path of ['/api/fauna', '/api/index?__route=fauna', '/api/fauna?__route=fauna']) {
    const response = await request(handle, path)
    assert.equal(response.statusCode, 200)
    assert.equal(cache(response), policy)
    assert.equal(response.headers.get('vary'), 'Authorization')
    assert.equal(response.headers.get('x-catalog-cache-policy'), 'public-60')
    assert.deepEqual(response.data, published)
  }
  assert.deepEqual(operations.reads, [{ p_admin: false }, { p_admin: false }, { p_admin: false }])
})

test('C11-CA3: contexto administrativo, cookie, autorización y recarga son privados', async () => {
  const { handle, operations, published, internal } = fixture()
  for (const path of ['/api/fauna?admin=1', '/api/index?__route=fauna&admin=1', '/api/fauna?__route=fauna&admin=1']) {
    privateResponse(await request(handle, path), 401)
    privateResponse(await request(handle, path, { headers: { authorization: 'Bearer otro-rol-local' } }), 403)
    const authorized = await request(handle, path, { headers: token })
    privateResponse(authorized, 200)
    assert.deepEqual(authorized.data, internal)
  }
  for (const [path, headers] of [
    ['/api/fauna', { cookie: 'preferencia=local' }],
    ['/api/fauna', token],
    ['/api/fauna', { cookie: '' }],
    ['/api/fauna', { authorization: '' }],
    ['/api/fauna?refresh=1', {}],
    ['/api/index?__route=fauna&refresh=1', {}],
    ['/api/fauna?__route=fauna&refresh=1', {}],
    ['/api/fauna?__route=fauna', token],
    ['/api/fauna?__route=fauna', { cookie: 'preferencia=local' }],
    ['/api/fauna?__route=fauna', { cookie: '' }],
    ['/api/fauna?__route=fauna', { authorization: '' }],
  ]) {
    const response = await request(handle, path, { headers })
    privateResponse(response, 200)
    assert.deepEqual(response.data, published, path)
  }
  assert.deepEqual(operations.reads.map(x => x.p_admin), [true, true, true, ...Array(11).fill(false)])
})

test('C11-CA3: las variantes de consulta no canónicas no se almacenan como claves compartidas', async () => {
  const { handle, published } = fixture()
  for (const path of [
    '/api/fauna?idioma=es', '/api/fauna?admin=0', '/api/index?__route=fauna&idioma=es',
    '/api/fauna?__route=fauna&idioma=es', '/api/fauna?__route=fauna&admin=0',
    '/api/fauna?__route=fauna&__route=fauna', '/api/fauna?__route=fauna&__route=claims',
    '/api/fauna?__route=claims', '/api/fauna?__route=', '/api/index?__route=fauna&__route=fauna',
  ]) {
    const response = await request(handle, path)
    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.data, published)
    assert.equal(cache(response), 'no-store', path)
    assert.equal(response.headers.get('x-catalog-cache-policy'), 'no-store-noncanonical')
  }
})

test('C11-CA3: métodos no permitidos, errores de lectura y cambios del catálogo son privados', async () => {
  const { handle, operations, internal } = fixture()
  const body = { action: 'species-delete', record: { slug: 'alpaca' }, version: 1 }
  const defaultPost = { method: 'POST', headers: { ...token, 'content-type': 'application/json' }, body }
  for (const method of ['HEAD', 'PUT']) {
    const response = await request(handle, '/api/fauna', { method })
    privateResponse(response, 405)
    assert.equal(response.headers.get('allow'), 'GET, POST')
  }
  privateResponse(await request(handle, '/api/fauna', { ...defaultPost, body: '{' }), 400)
  privateResponse(await request(handle, '/api/fauna', { ...defaultPost, headers: token }), 415)
  privateResponse(await request(handle, '/api/fauna', { ...defaultPost, headers: {} }), 401)
  assert.deepEqual(operations.changes, [])
  const changed = await request(handle, '/api/index?__route=fauna', defaultPost)
  privateResponse(changed, 200)
  assert.deepEqual(changed.data, internal)
  assert.equal(operations.changes.length, 1)
  privateResponse(await request(fixture({ ready: false }).handle, '/api/fauna'), 503)
  privateResponse(await request(fixture({ readError: { code: 'PGRST202' } }).handle, '/api/fauna'), 503)
  privateResponse(await request(fixture({ writeError: { code: '40001' } }).handle, '/api/fauna', defaultPost), 409)
})

test('C11-CA3: ningún otro endpoint del router comparte sus respuestas', async () => {
  const { handle, operations } = fixture()
  const other = {
    'fauna-media': ['GET', undefined, 405],
    documents: ['DELETE', undefined, 400],
    claims: ['GET', undefined, 200],
    tariffs: ['POST', { action: 'save', id: 'adulto', price: 8 }, 200],
    staff: ['GET', undefined, 200],
    'staff-access': ['POST', undefined, 200],
  }
  for (const [route, [method, body, expected]] of Object.entries(other)) {
    for (const path of ['/api/' + route, '/api/index?__route=' + route]) {
      const response = await request(handle, path, { method, headers: { ...token, 'content-type': 'application/json' }, body })
      assert.equal(response.statusCode, expected, path)
      privateResponse(response)
      privateResponse(await request(handle, path, { method: 'PUT' }), 405)
    }
  }
  assert.deepEqual(operations.tariffs, [{ id: 'adulto', price: 8 }, { id: 'adulto', price: 8 }])
  privateResponse(await request(handle, '/api/no-existe'), 404)
})

test('C11-CA4: la API de medios no se cachea; cada subida usa una clave nueva y no sobrescribe', async () => {
  const { handle, operations } = fixture()
  const audio = Buffer.alloc(40)
  audio.write('OggS')
  const params = { method: 'POST', headers: { ...token, 'content-type': 'audio/ogg' }, body: audio }
  const first = await request(handle, '/api/fauna-media', params)
  const second = await request(handle, '/api/index?__route=fauna-media', params)
  for (const response of [first, second]) {
    privateResponse(response, 201)
    assert.match(response.data.src, /^https:\/\/fixture\.supabase\.co\/storage\/v1\/object\/public\/species-media\/[a-f0-9-]{36}\.ogg$/)
  }
  assert.notEqual(first.data.src, second.data.src)
  assert.equal(operations.uploads.length, 2)
  for (const item of operations.uploads) {
    assert.deepEqual(item.options, { contentType: 'audio/ogg', upsert: false, cacheControl: '31536000' })
    assert.deepEqual(item.bytes, audio)
  }
})
