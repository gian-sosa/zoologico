// Comparación diferencial sin cuentas, escrituras ni correo reales.
// Uso: node scripts/check-api-compatibility.mjs <commit-anterior>
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Readable } from 'node:stream'
import { createHash } from 'node:crypto'
import { backend } from '../server/app/bootstrap.mjs'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import { emptyClaim, validateClaim } from '../shared/claims.mjs'

const root = resolve(import.meta.dirname, '..')
const revision = process.argv[2]
if (!revision || !/^[a-f0-9]{7,40}$/.test(revision)) throw new Error('Indica el hash del commit anterior a la refactorización.')
const require = createRequire(resolve(root, 'package.json'))
globalThis.__compatCreateClient = require('@supabase/supabase-js').createClient
const sharp = require('sharp')
const urls = new Map()
const encode = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
function legacyUrl(name) {
  if (urls.has(name)) return urls.get(name)
  const source = execFileSync('git', ['show', `${revision}:api/${name}.mjs`], { cwd: root, encoding: 'utf8' })
  const code = source.replace(/from (['"])([^'"]+)\1/g, (_match, _quote, specifier) => {
    const target = specifier === '@supabase/supabase-js' ? encode('export const createClient=globalThis.__compatCreateClient')
      : specifier === './fauna.mjs' ? legacyUrl('fauna')
        : specifier.startsWith('.') ? pathToFileURL(resolve(root, 'api', specifier)).href : specifier
    return `from ${JSON.stringify(target)}`
  })
  const url = encode(code)
  urls.set(name, url)
  return url
}

const userId = '11111111-1111-4111-8111-111111111111'
const photoId = '22222222-2222-4222-8222-222222222222'
const details = validateClaim({ ...emptyClaim(), name: 'Persona de prueba', document_number: '12345678', address: 'Dirección de prueba', email: 'persona@example.test', item_description: 'Servicio de prueba', detail: 'Detalle de prueba de reclamación', request: 'Solicito una respuesta escrita', conformity: true }).value
const document = { name: 'Persona de prueba', institution: '', email: 'persona@example.test', phone: '', document_type: 'Solicitud', document_number: '', subject: 'Asunto de prueba', message: 'Contenido de prueba de la solicitud.', consent: true }
const webp = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'green' } }).webp().toBuffer()
async function multipart(pdf) {
  const form = new FormData()
  form.set('details', JSON.stringify(document))
  if (pdf !== undefined) form.set('attachment', new Blob([pdf], { type: 'application/pdf' }), 'document.pdf')
  const req = new Request('https://local.invalid', { method: 'POST', body: form })
  return { bytes: Buffer.from(await req.arrayBuffer()), type: req.headers.get('content-type') }
}
const plain = await multipart(), attached = await multipart('%PDF-1.7\ncontenido\n%%EOF'), fakePdf = await multipart('falso')
const cases = []
function add(endpoint, options = {}) { cases.push({ endpoint, ...options }) }
for (const endpoint of ['fauna', 'fauna-media', 'photos', 'documents', 'claims']) add(endpoint, { method: 'PUT' })
for (const [endpoint, method] of [['fauna', 'GET'], ['fauna-media', 'POST'], ['photos', 'POST'], ['documents', 'POST'], ['claims', 'POST']]) add(endpoint, { method, missing: true })
add('fauna', { method: 'GET' })
for (const mode of [{}, { token: false }, { nonMember: true }, { anonymous: true }, { email: 'other@example.test' }]) add('fauna', { method: 'GET', query: '?admin=1', ...mode })
for (const body of [{ action: 'species-save', record: seedCatalog.species[0], version: 1 }, { action: 'enclosure-save', record: seedCatalog.enclosures[0], version: 1 }, { action: 'species-delete', record: { slug: 'puma' }, version: 1 }, { action: 'bad', version: 1 }, { action: 'species-save', record: {}, version: 1 }, { version: -1 }, null]) add('fauna', { body })
for (const rpcError of ['40001', '23505', '23503', '23514', '22023', '42P01', 'PGRST202', 'PGRST205', 'unknown']) add('fauna', { method: 'GET', rpcError })
for (const [type, bytes] of [['image/webp', webp], ['image/webp', Buffer.from('falso')], ['audio/mpeg', Buffer.alloc(32)], ['audio/mpeg', Buffer.alloc(3145729)], ['image/svg+xml', Buffer.from('<svg/>')]]) add('fauna-media', { type, bytes })
for (const mode of [{}, { token: false }, { quota: true }, { storageError: true }, { confirm: false }]) add('photos', { type: 'image/webp', bytes: webp, ...mode })
for (const action of ['approve', 'reject', 'request-delete', 'reject-delete', 'approve-delete', 'constructor']) {
  for (const nonMember of [false, true]) add('photos', { method: 'PATCH', query: `?id=${photoId}&action=${action}`, nonMember })
}
for (const payload of [plain, attached, fakePdf]) add('documents', payload)
for (const mode of [{}, { nonMember: true }, { token: false }, { storageError: true }]) add('documents', { method: 'DELETE', query: `?id=${photoId}`, ...mode })
add('documents', { ...attached, quota: true })
add('documents', { ...attached, storageError: true })
add('claims', { method: 'GET' })
for (const mode of [{}, { duplicate: true }, { duplicate: true, hashConflict: true }]) add('claims', { body: { details, submission_key: userId }, ...mode })
add('claims', { body: { details: {}, submission_key: userId } })
add('claims', { body: { details, submission_key: 'bad' } })

function normalize(value) {
  return JSON.parse(JSON.stringify(value).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>').replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/g, '<time>'))
}
async function run(handler, fixture) {
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    const path = new URL(url).pathname, method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : null
    calls.push({ path, method, body, search: new URL(url).search, authorization: new Headers(init.headers).get('authorization') })
    if (path.endsWith('/user')) return Response.json({ id: userId, email: fixture.email ?? 'staff@unsch.edu.pe', is_anonymous: !!fixture.anonymous })
    if (path.endsWith('/photo_admins')) return Response.json(fixture.nonMember ? null : { user_id: userId })
    if (path.includes('/rpc/')) return fixture.rpcError ? Response.json({ code: fixture.rpcError }, { status: 400 }) : path.endsWith('zoo_catalog_read') ? Response.json(seedCatalog) : new Response(null, { status: 204 })
    if (path.startsWith('/storage/')) return fixture.storageError ? Response.json({ message: 'Storage failure' }, { status: 400 }) : Response.json({ Key: path })
    if (path.includes('visitor_photos')) {
      if (method === 'GET') return Response.json([{ id: photoId, owner_id: userId, object_path: `${userId}/${photoId}.webp`, status: 'pending', deletion_requested: true }])
      if (method === 'POST' && fixture.quota) return Response.json({ code: 'P0001' }, { status: 400 })
      if (method === 'PATCH') return Response.json(fixture.confirm === false ? [] : [{ id: photoId }])
      return new Response(null, { status: 204 })
    }
    if (path.includes('discount_requests')) {
      if (method === 'GET') return Response.json({ attachment_path: `${userId}/${photoId}.pdf` })
      if (method === 'POST' && fixture.quota) return Response.json({ code: 'P0001' }, { status: 400 })
      return new Response(null, { status: 204 })
    }
    if (path.includes('consumer_claims')) {
      if (method === 'POST' && fixture.duplicate) return Response.json({ code: '23505' }, { status: 409 })
      return Response.json({ id: photoId, code: 'LR-fixture', created_at: 'fixture-time', provider: { name: 'Fixture' }, details, receipt_email_status: 'pending', provider_actions: '', payload_hash: fixture.hashConflict ? 'other' : createHash('sha256').update(JSON.stringify(details)).digest('hex') })
    }
    if (String(url).startsWith('https://api.resend.com/')) return Response.json({}, { status: 503 })
    throw new Error('Unexpected fixture endpoint')
  }
  const req = Readable.from([fixture.bytes ?? Buffer.from(JSON.stringify(fixture.body ?? null))])
  Object.assign(req, { url: `/api/${fixture.endpoint}${fixture.query ?? ''}`, method: fixture.method ?? 'POST', headers: { 'content-type': fixture.type ?? 'application/json', ...(fixture.token === false ? {} : { authorization: 'Bearer fixture' }) } })
  const res = { statusCode: 200, headers: {}, setHeader(key, value) { this.headers[key] = value }, status(code) { this.statusCode = code; return this }, json(body) { this.body = body; return this } }
  await handler(req, res)
  return normalize({ status: res.statusCode, headers: res.headers, body: res.body, calls })
}
const env = { SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture-private', VITE_ADMIN_EMAIL_DOMAIN: 'unsch.edu.pe', CLAIMS_PROVIDER_NAME: 'Fixture', CLAIMS_PROVIDER_RUC: '20123456789', CLAIMS_PROVIDER_ADDRESS: 'Fixture address', CLAIMS_PRIVACY_EMAIL: 'privacy@example.test', CLAIMS_PRIVACY_NOTICE: 'Fixture notice', RESEND_API_KEY: 'fixture-disabled-real-mail', CLAIMS_EMAIL_FROM: 'fixture@example.test' }
const originalEnv = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]))
const originalFetch = globalThis.fetch
try {
  for (const fixture of cases) {
    Object.assign(process.env, env)
    if (fixture.missing) process.env.SUPABASE_SERVICE_ROLE_KEY = ''
    const legacy = (await import(legacyUrl(fixture.endpoint))).default
    const before = await run(legacy, fixture)
    const after = await run(backend.routes.get(`/api/${fixture.endpoint}`), fixture)
    assert.deepEqual(after, before, `${fixture.endpoint}: ${JSON.stringify({ ...fixture, bytes: undefined })}`)
  }
  console.log(`PASS: ${cases.length} contratos diferenciales contra ${revision}; respuestas y operaciones Supabase compatibles (fixtures).`)
} finally {
  globalThis.fetch = originalFetch
  delete globalThis.__compatCreateClient
  for (const [key, value] of Object.entries(originalEnv)) { if (value === undefined) delete process.env[key]; else process.env[key] = value }
}
