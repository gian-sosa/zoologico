import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { backend } from '../server/app/bootstrap.mjs'
const handler = backend.routes.get('/api/documents')

const id = '11111111-1111-4111-8111-111111111111'
const details = { name: 'Persona de prueba', institution: '', email: 'persona@example.test', phone: '', document_number: '', document_type: 'Solicitud', subject: 'Asunto de prueba', message: 'Contenido válido para la solicitud de prueba.', consent: true }

async function request({ method = 'POST', token = true, member = true, pdf, invalid = false, quota = false, storageError = false } = {}) {
  const previous = { fetch: globalThis.fetch, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY }
  process.env.SUPABASE_URL = 'https://documents.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture-not-secret'
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    const path = new URL(url).pathname
    calls.push({ path, method: init.method ?? 'GET', body: typeof init.body === 'string' ? JSON.parse(init.body) : null })
    if (path.endsWith('/user')) return Response.json({ id, is_anonymous: true })
    if (path.endsWith('/photo_admins')) return Response.json(member ? { user_id: id } : null)
    if (path.startsWith('/storage/')) return storageError ? Response.json({ message: 'storage failure' }, { status: 400 }) : Response.json({})
    if (init.method === 'POST' && quota) return Response.json({ code: 'P0001' }, { status: 400 })
    if (!init.method || init.method === 'GET') return Response.json({ attachment_path: `${id}/${id}.pdf` })
    return new Response(null, { status: 204 })
  }
  const form = new FormData()
  form.set('details', JSON.stringify(invalid ? { ...details, consent: false } : details))
  if (pdf !== undefined) form.set('attachment', new Blob([pdf], { type: 'application/pdf' }), 'document.pdf')
  const encoded = new Request('https://local.invalid', { method: 'POST', body: form })
  const req = Readable.from([Buffer.from(await encoded.arrayBuffer())])
  Object.assign(req, { method, url: `/api/documents?id=${id}`, headers: { 'content-type': encoded.headers.get('content-type'), ...(token ? { authorization: 'Bearer fixture' } : {}) } })
  const res = { statusCode: 200, setHeader() {}, status(code) { this.statusCode = code; return this }, json(body) { this.body = body; return this } }
  try { await handler(req, res); return { ...res, calls } }
  finally {
    globalThis.fetch = previous.fetch
    for (const [name, value] of [['SUPABASE_URL', previous.url], ['SUPABASE_SERVICE_ROLE_KEY', previous.key]]) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value
    }
  }
}

test('documentos: contrato de métodos, sesión, campos y cuota', async () => {
  assert.equal((await request({ method: 'GET' })).statusCode, 405)
  assert.equal((await request({ token: false })).statusCode, 401)
  const invalid = await request({ invalid: true })
  assert.equal(invalid.statusCode, 400)
  assert.ok(!invalid.calls.some(c => c.method === 'POST'))
  assert.equal((await request({ quota: true })).statusCode, 429)
})
test('documentos: reserva received sin adjunto; con PDF reserva antes de Storage y confirma', async () => {
  const plain = await request()
  assert.equal(plain.statusCode, 201)
  assert.equal(plain.calls.find(c => c.method === 'POST').body.submission_status, 'received')
  const attached = await request({ pdf: '%PDF-1.7\ncontenido\n%%EOF' })
  assert.equal(attached.statusCode, 201)
  const writes = attached.calls.filter(c => ['POST', 'PATCH'].includes(c.method))
  assert.equal(writes[0].body.submission_status, 'uploading')
  assert.match(writes[1].path, /storage/)
  assert.equal(writes[2].body.submission_status, 'received')
  assert.equal((await request({ pdf: 'falso' })).statusCode, 400)
  const failed = await request({ pdf: '%PDF-1.7\n%%EOF', storageError: true })
  assert.equal(failed.statusCode, 500)
  assert.ok(!failed.calls.some(c => c.method === 'PATCH'))
})
test('documentos: eliminación exige membresía y elimina Storage antes de la fila', async () => {
  assert.equal((await request({ method: 'DELETE', member: false })).statusCode, 403)
  const deleted = await request({ method: 'DELETE' })
  assert.equal(deleted.statusCode, 200)
  assert.deepEqual(deleted.body, { id })
  const writes = deleted.calls.filter(c => c.method === 'DELETE')
  assert.match(writes[0].path, /storage/)
  assert.match(writes[1].path, /discount_requests/)
})
