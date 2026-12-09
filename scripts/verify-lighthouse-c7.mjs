// C7-CA3: una navegación instrumentada real por muestra; la persistencia y los
// servicios externos quedan confinados al laboratorio efímero ya usado por E2E.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import lighthouse from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'
import sharp from 'sharp'
import { createBackend } from '../server/app/bootstrap.mjs'
import { seedDatabase, seedPhoto } from '../tests/e2e/persistence.mjs'
import { transport } from '../tests/e2e/transport.mjs'

const categories = ['accessibility', 'performance', 'best-practices', 'seo']
const routes = [
  { key: 'inicio', path: '/' },
  { key: 'explorar', path: '/explorar' },
  { key: 'entradas', path: '/entradas' },
]
const profiles = ['mobile', 'desktop']
const sampleCount = 3
const local = '127.0.0.1'
const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const root = resolve(process.env.LIGHTHOUSE_SOURCE_ROOT ?? projectRoot)
const output = resolve(process.env.LIGHTHOUSE_OUTPUT ?? 'artifacts/ux/lighthouse')
const label = process.env.LIGHTHOUSE_LABEL ?? 'medicion-local'
const executable = process.env.PLAYWRIGHT_EXECUTABLE_PATH ?? process.env.CHROME_PATH ?? chromium.executablePath()
const directFetch = globalThis.fetch
const service = 'fixture-lighthouse-service'
const temp = await mkdtemp(join(tmpdir(), 'totorilla-c7-'))
const dist = join(temp, 'dist')
const chromeProfile = join(temp, 'chrome')
let db, server, chrome

async function port() {
  const socket = createServer()
  socket.listen(0, local)
  await once(socket, 'listening')
  const number = socket.address().port
  await new Promise((done, reject) => socket.close(error => error ? reject(error) : done()))
  return number
}

const median = values => {
  const sorted = values.filter(Number.isFinite).toSorted((a, b) => a - b)
  return sorted.length === sampleCount ? sorted[Math.floor(sorted.length / 2)] : null
}
const metrics = {
  lcpMs: 'largest-contentful-paint', cls: 'cumulative-layout-shift',
  fcpMs: 'first-contentful-paint', tbtMs: 'total-blocking-time',
}
const aggregate = (samples, key, fields) => Object.fromEntries(
  fields.map(field => [field, median(samples.map(sample => sample[key][field]))]),
)

try {
  const previewPort = await port()
  const debugPort = await port()
  const origin = 'http://' + local + ':' + previewPort
  const definitions = {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(origin),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': '"fixture-lighthouse-anon"',
    'import.meta.env.VITE_ADMIN_EMAIL_DOMAIN': '"unsch.edu.pe"',
  }
  // No leer .env del proyecto al compilar; sobreescribir los tres valores de
  // Supabase/Auth que admite la SPA con datos efímeros y locales.
  await build({ root, envDir: false, define: definitions, build: { outDir: dist, emptyOutDir: true }, logLevel: 'warn' })
  db = await seedDatabase()
  const photo = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#427745' } }).webp().toBuffer()
  const objects = new Map([['nosotros/' + seedPhoto, photo]])
  const localFetch = (request, init) => {
    assert.equal(new URL(request instanceof Request ? request.url : request).origin, origin, 'Solo se permite tráfico al laboratorio')
    return directFetch(request, { ...init, redirect: 'error' })
  }
  const backend = createBackend({ client: authorization => createClient(origin, service, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: localFetch, ...(authorization ? { headers: { Authorization: authorization } } : {}) },
  }) })
  const serviceTransport = transport({ db, objects, sessions: new Map(), service })
  server = await preview({
    root, envDir: false, configFile: false, build: { outDir: dist }, logLevel: 'warn',
    preview: { host: local, port: previewPort, strictPort: true },
    plugins: [{ name: 'lighthouse-c7-preview', configurePreviewServer(vite) {
      vite.middlewares.use(serviceTransport)
      vite.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        res.status = code => { res.statusCode = code; return res }
        res.json = value => {
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify(value))
        }
        void backend.handle(req, res).catch(next)
      })
    } }],
  })
  const catalog = await localFetch(origin + '/api/fauna').then(response => {
    assert.equal(response.status, 200, 'La auditoría usa el catálogo local activo, nunca un fallback de error')
    return response.json()
  })
  assert.ok(catalog.species.length && catalog.enclosures.length, 'El catálogo de auditoría no debe estar vacío')
  const tariffs = await localFetch(origin + '/rest/v1/tariff_overrides?select=id,price').then(response => {
    assert.equal(response.status, 200, 'La auditoría usa las tarifas del laboratorio')
    return response.json()
  })
  assert.ok(tariffs.some(item => item.id === 'adulto' && Number(item.price) === 8))
  await mkdir(output, { recursive: true })
  await mkdir(chromeProfile, { recursive: true })
  chrome = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-background-networking', '--no-first-run',
    '--no-default-browser-check', '--disable-dev-shm-usage', '--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--remote-debugging-address=' + local, '--remote-debugging-port=' + debugPort,
    '--user-data-dir=' + chromeProfile, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, XDG_CACHE_HOME: join(temp, 'cache') } })
  let chromeError = ''
  chrome.stderr.on('data', bytes => { chromeError = (chromeError + bytes.toString()).slice(-4000) })
  let spawnError
  chrome.on('error', error => { spawnError = error })
  let version
  for (let attempts = 0; attempts < 100 && !version; attempts++) {
    if (spawnError || chrome.exitCode !== null) throw spawnError ?? new Error('Chromium terminó antes de iniciar: ' + chromeError)
    try {
      version = await directFetch('http://' + local + ':' + debugPort + '/json/version', { signal: AbortSignal.timeout(500) }).then(response => response.json())
    } catch {
      await new Promise(done => setTimeout(done, 100))
    }
  }
  assert.ok(version?.Browser, 'Chromium no respondió en el puerto local de depuración: ' + chromeError)
  const started = new Date().toISOString()
  const summary = { label, architecture: process.arch, node: process.version, browser: version.Browser,
    started, executable: basename(executable), categories, sampleCount, evidence: [],
    scope: 'Build de producción; navegador local, API y PostgreSQL en memoria, sin sistema remoto ni datos de campo.',
  }
  for (const route of routes) {
    for (const profile of profiles) {
      const samples = []
      const dir = join(output, route.key, profile)
      await mkdir(dir, { recursive: true })
      for (let index = 1; index <= sampleCount; index++) {
        const config = profile === 'desktop' ? desktopConfig : undefined
        const result = await lighthouse(origin + route.path,
          { hostname: local, port: debugPort, logLevel: 'error', output: ['json', 'html'], onlyCategories: categories }, config)
        assert.ok(result, 'Lighthouse no devolvió resultados')
        const { lhr, report } = result
        summary.lighthouse = lhr.lighthouseVersion
        const stem = 'muestra-' + index
        const [jsonReport, htmlReport] = report
        await Promise.all([
          writeFile(join(dir, stem + '.json'), jsonReport),
          writeFile(join(dir, stem + '.html'), htmlReport),
        ])
        console.log(label, route.path, profile, stem, lhr.runtimeError?.code ?? 'ok')
        assert.equal(lhr.runtimeError, undefined, lhr.runtimeError?.message ?? 'No se admite medición incompleta')
        assert.equal(lhr.finalDisplayedUrl, origin + route.path, 'La ruta final no coincide con la auditada')
        const network = lhr.audits['network-requests']?.details?.items ?? []
        assert.ok(network.length, 'Lighthouse debe registrar la navegación')
        assert.deepEqual(network.map(item => item.url).filter(url => /^https?:/.test(url) && new URL(url).origin !== origin),
          [], 'No se acepta una medición con tráfico externo')
        const scores = Object.fromEntries(categories.map(id => [id, typeof lhr.categories[id]?.score === 'number' ? lhr.categories[id].score * 100 : null]))
        const measurements = Object.fromEntries(Object.entries(metrics).map(([id, audit]) => [id, lhr.audits[audit]?.numericValue ?? null]))
        const accessibilityFailures = Object.values(lhr.audits)
          .filter(audit => lhr.categories.accessibility.auditRefs.some(ref => ref.id === audit.id) && audit.score !== null && audit.score < 1)
          .map(audit => audit.id).sort()
        samples.push({ index, scores, measurements, accessibilityFailures, fetchTime: lhr.fetchTime, warnings: lhr.runWarnings })
      }
      summary.evidence.push({ route: route.path, profile, samples,
        medianScores: aggregate(samples, 'scores', categories),
        medianMeasurements: aggregate(samples, 'measurements', Object.keys(metrics)),
      })
      await writeFile(join(output, 'resumen.json'), JSON.stringify(summary, null, 2) + '\n')
    }
  }
  summary.finished = new Date().toISOString()
  await writeFile(join(output, 'resumen.json'), JSON.stringify(summary, null, 2) + '\n')
  console.table(summary.evidence.map(row => ({ route: row.route, profile: row.profile,
    ...Object.fromEntries(Object.entries(row.medianScores).map(([key, score]) => [key, score === null ? null : Math.round(score)])),
  })))
} finally {
  if (chrome && chrome.exitCode === null && !chrome.killed) {
    chrome.kill()
    await Promise.race([once(chrome, 'close').catch(() => {}), new Promise(done => setTimeout(done, 3000))])
  }
  if (server) await new Promise((done, reject) => server.httpServer.close(error => error ? reject(error) : done()))
  await db?.close()
  await rm(temp, { recursive: true, force: true })
}
