// Una única iteración funcional, separada de las campañas de lectura AC05.
// Escucha en 127.0.0.1 con puerto y credenciales efímeros. No acepta host/URL.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import { createBackend } from '../server/app/bootstrap.mjs'
import { identity, seedDatabase } from '../tests/e2e/persistence.mjs'
import { transport } from '../tests/e2e/transport.mjs'

const [directory, ...extra] = process.argv.slice(2)
assert.ok(directory && !extra.length, 'Uso: node scripts/k6-lab-writes.mjs CARPETA_DE_EVIDENCIA')
const output = resolve(directory)
const k6 = process.env.K6_BINARY ?? 'k6'
const profile = fileURLToPath(new URL('../tests/load/writes-c13.k6.js', import.meta.url))
const exec = promisify(execFile)
const secret = () => randomBytes(24).toString('hex')
const nonce = secret()
const session = secret()
const service = secret()
const reqBudget = 14
const bodyBudget = 8192
const subject = identity('visitor')
const priorFetch = globalThis.fetch
const env = {
  SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: service,
  CLAIMS_PROVIDER_NAME: 'Zoológico sintético', CLAIMS_PROVIDER_RUC: '00000000000',
  CLAIMS_PROVIDER_ADDRESS: 'Laboratorio local', CLAIMS_PRIVACY_EMAIL: 'privacidad@example.test',
  CLAIMS_PRIVACY_NOTICE: 'Ejercicio sin datos personales.', RESEND_API_KEY: 'inactivo-laboratorio',
  CLAIMS_EMAIL_FROM: 'no-enviar@example.test',
}
const prior = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]))
const objects = new Map()
const attempts = []
let origin, server, db, exitCode = null, blockedOutside = 0
const deliberateInternal = new Map([
  ['/auth/v1/user', new Set(['GET'])],
  ['/rest/v1/discount_requests', new Set(['POST', 'PATCH'])],
  ['/rest/v1/consumer_claims', new Set(['GET', 'POST'])],
])
const storagePath = /^\/storage\/v1\/object\/request-documents\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.pdf$/
const isInternal = (path, method) => deliberateInternal.get(path)?.has(method) || (method === 'POST' && storagePath.test(path))
const record = { label: '1 VU · prueba funcional de escrituras', startedAt: new Date().toISOString(),
  scope: 'Loopback, backend y migraciones reales en PGlite; transporte local Auth/PostgREST/Storage. Sin correo ni servicios remotos.' }

try {
  await mkdir(output, { recursive: true })
  const { stdout: version } = await exec(k6, ['version'], { timeout: 8000 })
  record.k6 = version.trim()
  db = await seedDatabase()
  const sessions = new Map([[session, { user: subject }]])
  const adapter = transport({ db, objects, sessions, service })
  const localFetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input)
    const method = init?.method ?? 'GET'
    if (url.origin !== origin || !isInternal(url.pathname, method)) {
      blockedOutside++
      throw new Error('El backend de prueba solo admite operaciones internas autorizadas de loopback.')
    }
    return priorFetch(input, { ...init, redirect: 'error' })
  }
  globalThis.fetch = localFetch
  const { handle } = createBackend({ client: () => createClient(origin, service, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: localFetch },
  }) })
  server = createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname
    const method = req.method
    res.status = code => { res.statusCode = code; return res }
    res.json = body => {
      res.setHeader('content-type', 'application/json')
      return res.end(JSON.stringify(body))
    }
    if (isInternal(pathname, method)) {
      const internalAuth = pathname === '/auth/v1/user' ? session : service
      if (req.headers.authorization !== 'Bearer ' + internalAuth) {
        // GoTrue pregunta por el usuario con el token de la sesión, no la clave de servicio.
        return res.status(403).json({ error: 'Solo laboratorio.' })
      }
      void adapter(req, res, () => res.status(404).json({ error: 'Operación ausente.' }))
      return
    }
    if (req.headers['x-c13-write-nonce'] !== nonce) return res.status(403).json({ error: 'Solo laboratorio.' })
    if (req.url === '/__c13_write_fixture' && method === 'GET') return res.json({ fixture: 'totorilla-c13-write-only' })
    if (method !== 'POST' || !['/api/documents', '/api/claims'].includes(req.url)) return res.status(404).json({ error: 'Fuera del escenario.' })
    const size = Number(req.headers['content-length'])
    if (!Number.isSafeInteger(size) || size < 1 || size > bodyBudget || attempts.length >= reqBudget) {
      return res.status(429).json({ error: 'Presupuesto del laboratorio agotado.' })
    }
    const sample = { route: req.url }
    attempts.push(sample)
    res.once('finish', () => { sample.status = res.statusCode })
    void handle(req, res).catch(() => {
      if (!res.headersSent) res.status(500).json({ error: 'Fallo local inesperado.' })
      else res.end()
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  origin = 'http://127.0.0.1:' + port
  Object.assign(process.env, { ...env, SUPABASE_URL: origin })

  const summary = resolve(output, 'summary.json')
  const childEnv = { PATH: process.env.PATH, LANG: 'C.UTF-8', K6_NO_USAGE_REPORT: 'true', GOMAXPROCS: '1',
    C13_WRITE_PORT: String(port), C13_WRITE_NONCE: nonce, C13_WRITE_SESSION: session, C13_WRITE_SUMMARY: summary }
  try {
    await exec(k6, ['run', '--quiet', profile], { env: childEnv, timeout: 45_000 })
    exitCode = 0
  } catch (error) {
    exitCode = typeof error.code === 'number' ? error.code : -1
    record.runnerError = String(error.stderr ?? 'No finalizó k6.').split(nonce).join('[efímero]').split(session).join('[efímero]').slice(0, 1800)
  }

  const { rows: [docs] } = await db.query(`select count(*)::int total,
    (count(*) filter (where submission_status = 'received'))::int recibidas,
    (count(*) filter (where attachment_path is not null))::int con_adjuntos
    from public.discount_requests where owner_id = $1`, [subject.id])
  const { rows: [quota] } = await db.query("select coalesce(sum(total),0)::int total from private.daily_submissions where owner_id = $1 and kind = 'document'", [subject.id])
  const { rows: [claims] } = await db.query("select count(*)::int total, count(*) filter (where receipt_email_status = 'not_requested')::int sin_correo from public.consumer_claims")
  const statuses = route => attempts.filter(item => item.route === route).map(item => item.status)
  record.persistence = { documents: docs, quota: quota.total, claims, storageObjects: objects.size, blockedOutside }
  record.responses = { documents: statuses('/api/documents'), claims: statuses('/api/claims') }
  record.k6Exit = exitCode
  if (exitCode === 0) {
    const result = JSON.parse(await readFile(summary, 'utf8'))
    assert.equal(result.metrics.c13_write_operations.values.count, reqBudget)
    assert.equal(result.metrics.checks.values.rate, 1)
  }
  assert.equal(exitCode, 0, 'k6 no aprobó el escenario funcional.')
  assert.deepEqual(record.responses.documents, [...Array(10).fill(201), 429])
  assert.deepEqual(record.responses.claims, [201, 201, 409])
  assert.deepEqual(docs, { total: 10, recibidas: 10, con_adjuntos: 1 })
  assert.equal(quota.total, 10)
  assert.deepEqual(claims, { total: 1, sin_correo: 1 })
  assert.equal(objects.size, 1)
  assert.equal(blockedOutside, 0)
  record.passed = true
} catch (error) {
  record.passed = false
  record.error = String(error.message).split(nonce).join('[efímero]').split(session).join('[efímero]').split(service).join('[efímero]')
  throw error
} finally {
  if (server?.listening) await new Promise((done, reject) => server.close(error => error ? reject(error) : done()))
  await db?.close()
  globalThis.fetch = priorFetch
  for (const [name, value] of Object.entries(prior)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  record.finishedAt = new Date().toISOString()
  await writeFile(resolve(output, 'persistencia.json'), JSON.stringify(record, null, 2) + '\n')
}
console.log('Aprobado: 10 solicitudes, cuota 429, un adjunto y una reclamación sin correo; 14 POST sintéticos.')
