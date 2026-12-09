// SDD C5-CA2: entrada HTTP real, con Supabase y correo sustituidos en el límite fetch.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { after, before, beforeEach, test } from 'node:test'
import handle from '../api/index.mjs'
import { emptyClaim } from '../shared/claims.mjs'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'

const id = suffix => `00000000-0000-4000-8000-00000000000${suffix}`
const person = (n, email) => ({ id: id(n), email, is_anonymous: false,
  email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'google' } })
const users = {
  general: person(1, 'general@unsch.edu.pe'), admin: person(2, 'admin@unsch.edu.pe'),
  collaborator: person(3, 'collaborator@unsch.edu.pe'), pending: person(4, 'pending@unsch.edu.pe'),
}
const initialMembers = ['administrador_general', 'administrador_zoologico', 'colaborador'].map((role, i) => {
  const user = Object.values(users)[i]
  return { role, user_id: user.id, email: user.email }
})
const invited = { email: users.pending.email, role: 'colaborador', expires_at: '2099-01-01T00:00:00Z' }
const fields = {
  name: 'Persona de la prueba', institution: '', email: 'persona@example.test', phone: '',
  document_number: '', document_type: 'Solicitud', subject: 'Asunto de la prueba', message: 'Contenido válido para la solicitud de prueba.', consent: true,
}
const claim = { submission_key: id(5), details: {
  ...emptyClaim(), name: 'Persona de prueba', document_number: '12345678', address: 'Domicilio de prueba',
  item_description: 'Visita de prueba', detail: 'Detalle sintético de la vista', request: 'Solicito una respuesta por escrito.',
  conformity: true, response_channel: 'Domicilio',
} }

const env = {
  SUPABASE_URL: 'https://criterio5.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture-not-real',
  VITE_ADMIN_EMAIL_DOMAIN: 'unsch.edu.pe', CLAIMS_PROVIDER_NAME: 'Proveedor de prueba',
  CLAIMS_PROVIDER_RUC: '20123456789', CLAIMS_PROVIDER_ADDRESS: 'Dirección sintética',
  CLAIMS_PRIVACY_EMAIL: 'privacy@example.test', CLAIMS_PRIVACY_NOTICE: 'Aviso de prueba',
  RESEND_API_KEY: 'fixture-mail-not-real', CLAIMS_EMAIL_FROM: 'mail@example.test',
}
const nativeFetch = globalThis.fetch
const previousEnv = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]))
const faults = {
  conflict: { code: '23505' },
  catalogReference: { code: '23503' },
  schemaMissing: { code: 'PGRST202' },
  unavailable: { code: 'fixture_failure', message: 'interno-no-publicar' },
}
const empty = () => new Response(null, { status: 204 })
const json = value => Response.json(value)
const error = (value, status = 400) => Response.json(value, { status })
let server, base, state
before(async () => {
  Object.assign(process.env, env)
  // El cliente HTTP de las pruebas solo conecta al servidor loopback. Cualquier
  // llamada externa del código productivo llega a este doble, nunca a la red.
  globalThis.fetch = (input, init) => fakeExternal(input, init)
  server = createServer((req, res) => {
    res.status = code => { res.statusCode = code; return res }
    res.json = body => {
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(body))
      return res
    }
    void handle(req, res).catch(() => {
      if (!res.headersSent) res.status(500).json({ error: 'Excepción fuera del controlador' })
      else res.end()
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  globalThis.fetch = nativeFetch
  for (const [key, value] of Object.entries(previousEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  if (server?.listening) await new Promise((resolve, reject) => server.close(e => e ? reject(e) : resolve()))
})
beforeEach(() => {
  state = { calls: [], members: initialMembers.map(member => ({ ...member })), invitations: [{ ...invited }],
    claims: new Map(), documents: new Map(), fault: null }
})

async function fakeExternal(input, init = {}) {
  const url = new URL(input)
  assert.equal(url.origin, env.SUPABASE_URL, 'No se admite tráfico externo; los casos de reclamos no solicitan correo')
  const method = init.method ?? 'GET'
  const path = url.pathname
  const resource = path.split('/').at(-1)
  const body = typeof init.body === 'string' && method !== 'GET' ? JSON.parse(init.body) : init.body
  const authorization = new Headers(init.headers).get('authorization')
  const eq = key => url.searchParams.get(key)?.replace(/^eq\./, '')
  state.calls.push({ path, method, body, authorization })
  if (state.fault?.resource === resource) return error(state.fault.value)
  if (path === '/auth/v1/user') {
    const user = users[authorization?.slice(7)]
    return user ? json(user) : error({ message: 'Sesión inválida' }, 401)
  }
  if (resource === 'photo_admins') {
    if (method === 'POST') {
      state.members.push(body)
      return json({ role: body.role })
    }
    const user = eq('user_id')
    if (!user) return json(state.members)
    const allowed = url.searchParams.get('role')
    const matches = state.members.find(member => member.user_id === user && (!allowed || allowed.slice(4, -1).split(',').includes(member.role)))
    // PostgREST usa un arreglo para maybeSingle() mediante GET.
    return json(matches ? [matches] : [])
  }
  if (resource === 'staff_invitations') {
    return json(eq('email') ? state.invitations.filter(row => row.email === eq('email')) : state.invitations)
  }
  if (resource === 'manage_staff') {
    if (body.p_operation === 'invite') {
      if (state.invitations.some(row => row.email === body.p_email)) return error(faults.conflict, 409)
      state.invitations.push({ email: body.p_email, role: body.p_role, expires_at: invited.expires_at })
    } else if (body.p_operation === 'revoke') {
      state.invitations = state.invitations.filter(row => row.email !== body.p_email)
    }
    return json({ ok: true })
  }
  if (resource === 'zoo_catalog_read') return json({
    species: body.p_admin ? seedCatalog.species.slice(0, 2) : seedCatalog.species.slice(0, 1),
    enclosures: seedCatalog.enclosures.slice(0, 1),
  })
  if (resource === 'zoo_catalog_change') return empty()
  if (path.startsWith('/storage/v1/object/species-media/')) return json({ Key: path })
  if (resource === 'discount_requests') {
    if (method === 'POST') state.documents.set(body.id, body)
    if (method === 'GET') {
      const record = state.documents.get(eq('id'))
      return json(record ? [record] : [])
    }
    if (method === 'DELETE') state.documents.delete(eq('id'))
    return empty()
  }
  if (resource === 'consumer_claims') {
    if (method === 'GET') return json(state.claims.get(eq('submission_key')))
    if (state.claims.has(body.submission_key)) return error(faults.conflict, 409)
    const created = { ...body, id: id(6), code: 'LR-001', created_at: '2026-01-01T00:00:00Z', provider_actions: '' }
    state.claims.set(body.submission_key, created)
    return json(created)
  }
  if (resource === 'tariff_overrides') return empty()
  throw new Error(`Ruta no implementada en el doble: ${method} ${path}`)
}

async function request(path, { method = 'GET', actor, body, format } = {}) {
  const headers = {}
  if (actor) headers.authorization = `Bearer ${actor}`
  if (format) headers['content-type'] = format
  if (body !== undefined && !(body instanceof FormData) && !Buffer.isBuffer(body)) {
    headers['content-type'] ??= 'application/json'
    body = JSON.stringify(body)
  }
  const response = await nativeFetch(base + path, { method, body, headers })
  assert.match(response.headers.get('content-type') ?? '', /^application\/json/)
  return { status: response.status, headers: response.headers, data: await response.json() }
}
const operations = resource => state.calls.filter(call => call.path.endsWith(`/${resource}`))
const errorContract = (response, status) => {
  assert.equal(response.status, status)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(typeof response.data.error, 'string')
  assert.doesNotMatch(JSON.stringify(response.data), /interno-no-publicar|fixture-not-real/)
}

test('C5-CA2 fauna: catálogo público y administrativo, y error de esquema a través del router', async () => {
  const publicResult = await request('/api/fauna')
  assert.equal(publicResult.status, 200)
  assert.deepEqual(publicResult.data.species, seedCatalog.species.slice(0, 1))
  assert.deepEqual(publicResult.data.enclosures, seedCatalog.enclosures.slice(0, 1))
  assert.match(publicResult.headers.get('cache-control'), /s-maxage=60/)
  const adminResult = await request('/api/index?__route=fauna&admin=1', { actor: 'admin' })
  assert.equal(adminResult.status, 200)
  assert.equal(adminResult.data.species.length, 2)
  assert.equal(adminResult.headers.get('cache-control'), 'no-store')
  assert.deepEqual(operations('zoo_catalog_read').map(call => call.body.p_admin), [false, true])
  state.fault = { resource: 'zoo_catalog_read', value: faults.schemaMissing }
  const missing = await request('/api/fauna')
  errorContract(missing, 503)
  assert.equal(missing.data.code, 'CATALOG_NOT_READY')
})

test('C5-CA2 recintos: cambio con actor y versión; asociación rechazada como conflicto', async () => {
  const body = { action: 'enclosure-save', record: seedCatalog.enclosures[0], version: 7 }
  const params = { actor: 'admin', method: 'POST', body }
  assert.equal((await request('/api/fauna', params)).status, 200)
  const mutation = operations('zoo_catalog_change')[0].body
  assert.equal(mutation.p_record.id, body.record.id)
  assert.equal(mutation.p_action, 'enclosure-save')
  assert.equal(mutation.p_actor, users.admin.id)
  assert.equal(mutation.p_expected, 7)
  state.fault = { resource: 'zoo_catalog_change', value: faults.catalogReference }
  errorContract(await request('/api/fauna', { ...params, body: { ...body, action: 'enclosure-delete' } }), 409)
  assert.equal(operations('zoo_catalog_read').length, 1, 'Una operación fallida no carga el catálogo actualizado')
})

test('C5-CA2 fauna-media: un WebP inválido no escribe y un audio OGG se publica con identificador', async () => {
  errorContract(await request('/api/fauna-media', { method: 'POST', actor: 'admin', body: Buffer.from('sin imagen'), format: 'image/webp' }), 400)
  assert.equal(state.calls.filter(call => call.path.startsWith('/storage/')).length, 0)
  const audio = Buffer.alloc(40)
  audio.write('OggS')
  const uploaded = await request('/api/index?__route=fauna-media', { method: 'POST', actor: 'admin', body: audio, format: 'audio/ogg' })
  assert.equal(uploaded.status, 201)
  assert.match(uploaded.data.src, /^https:\/\/criterio5\.invalid\/storage\/v1\/object\/public\/species-media\/[a-f0-9-]{36}\.ogg$/)
  assert.equal(state.calls.filter(call => call.path.startsWith('/storage/')).length, 1)
})

test('C5-CA2 documentos: la solicitud multipart persiste y la baja administrativa se confirma en JSON', async () => {
  const form = new FormData()
  form.set('details', JSON.stringify(fields))
  const created = await request('/api/documents', { actor: 'pending', method: 'POST', body: form })
  assert.equal(created.status, 201)
  const record = state.documents.get(created.data.id)
  assert.ok(record)
  assert.equal(record.owner_id, users.pending.id)
  assert.equal(record.submission_status, 'received')
  const path = `/api/index?__route=documents&id=${created.data.id}`
  errorContract(await request(path, { method: 'DELETE', actor: 'collaborator' }), 403)
  assert.equal(operations('discount_requests').filter(call => call.method === 'DELETE').length, 0)
  const removed = await request(path, { method: 'DELETE', actor: 'admin' })
  assert.equal(removed.status, 200)
  assert.deepEqual(removed.data, created.data)
  assert.equal(state.documents.size, 0)
  errorContract(await request(path, { method: 'DELETE', actor: 'admin' }), 404)
})

test('C5-CA2 reclamos: el replay conserva una hoja; cambiar datos con la misma clave da 409', async () => {
  const settings = await request('/api/claims')
  assert.equal(settings.status, 200)
  assert.deepEqual(Object.keys(settings.data).sort(), ['provider', 'ready'])
  assert.equal(settings.data.ready, true)
  const created = await request('/api/claims', { method: 'POST', body: claim })
  assert.equal(created.status, 201)
  assert.equal(created.data.receipt_email_status, 'not_requested')
  assert.equal(created.data.code, 'LR-001')
  assert.ok(!Object.hasOwn(created.data, 'payload_hash'))
  const replay = await request('/api/index?__route=claims', { method: 'POST', body: claim })
  assert.equal(replay.status, 201)
  assert.deepEqual(replay.data, created.data)
  errorContract(await request('/api/claims', { method: 'POST', body: { ...claim, details: { ...claim.details, request: 'Solicitud diferenciada por escrito.' } } }), 409)
  assert.equal(state.claims.size, 1)
})

test('C5-CA2 tarifas: lote transmite el JWT del actor; error de persistencia no expone diagnóstico', async () => {
  const tariffs = [{ id: 'ninos', price: 0 }, { id: 'park-moto', price: 2.5 }]
  const params = { method: 'POST', actor: 'admin', body: { action: 'save-many', tariffs } }
  const saved = await request('/api/index?__route=tariffs', params)
  assert.equal(saved.status, 200)
  assert.deepEqual(saved.data, { ok: true })
  assert.equal(operations('tariff_overrides').length, 1)
  assert.equal(operations('tariff_overrides')[0].authorization, 'Bearer admin')
  assert.deepEqual(operations('tariff_overrides')[0].body, tariffs)
  state.fault = { resource: 'tariff_overrides', value: faults.unavailable }
  errorContract(await request('/api/tariffs', params), 500)
})

test('C5-CA2 personal: listado acotado, invitación, conflicto y revocación por RPC', async () => {
  const path = '/api/staff'
  const list = await request(path, { actor: 'admin' })
  assert.equal(list.status, 200)
  assert.equal(list.data.role, 'administrador_zoologico')
  assert.deepEqual(list.data.members.map(member => member.role), ['colaborador'])
  assert.deepEqual(list.data.invitations.map(invitation => invitation.role), ['colaborador'])
  const email = 'nuevo@unsch.edu.pe'
  const invite = { method: 'POST', actor: 'admin', body: { email, role: 'colaborador' } }
  errorContract(await request(path, { ...invite, body: { ...invite.body, role: 'administrador_zoologico' } }), 403)
  assert.equal(operations('manage_staff').length, 0)
  const invitedResult = await request(path, invite)
  assert.equal(invitedResult.status, 200)
  assert.deepEqual(invitedResult.data, { ok: true })
  assert.deepEqual(operations('manage_staff')[0].body, {
    p_actor_id: users.admin.id, p_operation: 'invite', p_email: email, p_role: 'colaborador',
  })
  errorContract(await request(path, invite), 409)
  const removed = await request(`/api/index?__route=staff&email=${encodeURIComponent(email)}`, { method: 'DELETE', actor: 'admin' })
  assert.equal(removed.status, 200)
  assert.deepEqual(removed.data, { ok: true })
  assert.ok(!state.invitations.some(row => row.email === email))
})

test('C5-CA2 staff-access: activa una cuenta verificada con invitación vigente y no repite el alta', async () => {
  const path = '/api/staff-access'
  errorContract(await request(path, { method: 'POST' }), 401)
  const params = { method: 'POST', actor: 'pending' }
  state.invitations[0].expires_at = '2000-01-01T00:00:00Z'
  errorContract(await request(path, params), 403)
  assert.equal(operations('photo_admins').filter(call => call.method === 'POST').length, 0)
  state.invitations[0].expires_at = invited.expires_at
  const activated = await request(path, params)
  assert.equal(activated.status, 200)
  assert.deepEqual(activated.data, { role: 'colaborador' })
  const already = await request('/api/index?__route=staff-access', params)
  assert.equal(already.status, 200)
  assert.deepEqual(already.data, activated.data)
  assert.deepEqual(operations('photo_admins').filter(call => call.method === 'POST').map(call => call.body), [{
    user_id: users.pending.id, email: users.pending.email, role: 'colaborador',
  }])
})
