// C13: isolated HTTP fixture. The production backend is used only for public catalog reads.
import assert from 'node:assert/strict'
import { AsyncLocalStorage } from 'node:async_hooks'
import { timingSafeEqual } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { monitorEventLoopDelay, performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createBackend } from '../server/app/bootstrap.mjs'
import { asRole, seedDatabase } from '../tests/e2e/persistence.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const pages = new Set(['/', '/explorar', '/entradas', '/fauna/alpaca'])
const context = new AsyncLocalStorage()
let labCount = 0
let realFetch
async function guardedFetch(input, options) {
  const scope = context.getStore()
  if (!scope) return realFetch(input, options)
  const address = new URL(input instanceof Request ? input.url : input)
  if (address.origin !== scope.origin || address.username || address.password) {
    scope.blockExternal()
    throw new Error('C13 blocked outbound fetch')
  }
  return realFetch(input, { ...options, redirect: 'error' })
}
function retainNetworkGuard() {
  if (labCount++ === 0) {
    realFetch = globalThis.fetch
    globalThis.fetch = guardedFetch
  }
}
function releaseNetworkGuard() {
  if (--labCount === 0 && globalThis.fetch === guardedFetch) globalThis.fetch = realFetch
}
function sameSecret(wire, key) {
  if (typeof wire !== 'string' || wire.length !== key.length) return false
  const supplied = Buffer.from(wire)
  return supplied.length === key.length && timingSafeEqual(supplied, key)
}

async function loadBuild() {
  const dir = await mkdtemp(join(tmpdir(), 'totorilla-c13-'))
  try {
    await build({
      root, configFile: false, envDir: false, envPrefix: 'C13_NO_USER_BUILD_ENV_',
      plugins: [react(), tailwindcss()],
      cacheDir: join(dir, 'vite'), logLevel: 'silent', publicDir: false,
      build: { outDir: join(dir, 'dist'), target: 'es2022', cssMinify: true, chunkSizeWarningLimit: 500,
        rollupOptions: { output: { manualChunks(id) {
          if (id.includes('node_modules') && /react(-dom|-router-dom)?/.test(id)) return 'vendor'
        } } } },
    })
    const html = await readFile(join(dir, 'dist/index.html'))
    const path = html.toString().match(/<script\b[^>]*\bsrc=["'](\/assets\/[\w.-]+\.js)["']/)?.[1]
    assert.ok(path, 'No se descubrió un módulo JS de la compilación Vite')
    return { html, path, asset: await readFile(join(dir, 'dist', path.slice(1))) }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const acceptedRequests = 2_000_000
const acceptedBytes = 12 * 1024 ** 3
const contentType = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8', plain: 'text/plain; charset=utf-8',
}
const originHeaders = new Set(['cache-control', 'vary', 'x-catalog-cache-policy'])
const ms = ns => Number.isFinite(ns) && ns < 1e18 ? ns / 1e6 : null

export async function startLab({ secret, cacheEnabled = true, maxRequests = acceptedRequests, maxBytes = acceptedBytes } = {}) {
  assert.match(secret, /^[a-zA-Z0-9_-]{16,128}$/, 'Se requiere una clave efímera ASCII para el laboratorio')
  assert.ok(Number.isSafeInteger(maxRequests) && maxRequests > 0 && maxRequests <= acceptedRequests)
  assert.ok(Number.isSafeInteger(maxBytes) && maxBytes > 0 && maxBytes <= acceptedBytes)
  const key = Buffer.from(secret)
  const bundle = await loadBuild()
  const db = await seedDatabase()
  const engine = (await db.query('select version()')).rows[0].version
  const connections = new Set()
  const handlers = new Set()
  const totals = {
    requests: 0, responses: 0, bytes: 0, hit: 0, miss: 0, bypass: 0,
    originCalls: 0, repoCalls: 0, repoErrors: 0, externalBlocked: 0,
    openConnections: 0, peakConnections: 0, openedConnections: 0,
    inFlight: 0, peakInFlight: 0, limitRejected: 0, unauthorized: 0, methodRejected: 0, routeRejected: 0,
    coalesced: 0, internalErrors: 0,
  }
  const routes = Object.create(null)
  const statuses = Object.create(null)
  const loopDelay = monitorEventLoopDelay({ resolution: 20 })
  let initialCpu
  let initialLoop
  let peakRssBytes = 0
  let start
  let origin
  let cache
  let pending
  let disposed = false
  let shutdown

  const backend = createBackend({ client: () => ({
    async rpc(name, params) {
      assert.equal(name, 'zoo_catalog_read')
      assert.equal(params.p_admin, false)
      totals.repoCalls++
      try {
        const result = await asRole(db, { role: 'service_role' },
          tx => tx.query('select public.zoo_catalog_read(false) as catalogue'))
        return { data: result.rows[0].catalogue, error: null }
      } catch (error) {
        totals.repoErrors++
        return { data: null, error }
      }
    },
  }), identity: () => ({ catalogAdmin: () => { throw new Error('C13 public only') } }) })

  const handshake = Buffer.from(JSON.stringify({ lab: 'totorilla-c13-local', asset: bundle.path }))
  const peak = () => { totals.peakInFlight = Math.max(totals.inFlight, totals.peakInFlight) }
  const currentResponse = (res, { code, type, body, headers, state }) => {
    if (res.destroyed) return
    if (body.length > maxBytes - totals.bytes) {
      totals.limitRejected++
      code = 429
      type = 'plain'
      body = Buffer.alloc(0)
      headers = undefined
      state = 'BYPASS'
    }
    totals.bytes += body.length
    totals.responses++
    statuses[code] = (statuses[code] ?? 0) + 1
    if (state) totals[state.toLowerCase()]++
    res.writeHead(code, {
      'content-type': contentType[type], 'content-length': body.length, 'cache-control': 'no-store',
      ...headers,
      ...(state ? { 'x-c13-cache': state } : {}),
    })
    res.end(body)
  }
  const refuse = (res, code, why) => currentResponse(res, { code, type: 'plain', body: Buffer.from(why) })

  async function fromBackend(req) {
    const headers = Object.create(null)
    let code = 500
    let body
    const reply = {
      setHeader(name, value) {
        if (originHeaders.has(name.toLowerCase())) headers[name.toLowerCase()] = value
        return this
      },
      status(status) { code = status; return this },
      json(data) { body = Buffer.from(JSON.stringify(data)); return this },
    }
    totals.originCalls++
    await context.run({ origin, blockExternal: () => { totals.externalBlocked++ } },
      () => backend.handle(req, reply))
    assert.ok(body && (code < 300 || code > 399), 'C13 no permite redirecciones')
    return { code, type: 'json', body, headers }
  }
  async function catalogue(req, res) {
    // Only canonical public GETs are eligible. Explicit refresh never populates the shared cache.
    const eligible = cacheEnabled && req.url === '/api/fauna'
    if (!eligible) return currentResponse(res, { ...await fromBackend(req), state: 'BYPASS' })
    if (cache && performance.now() < cache.until) return currentResponse(res, { ...cache.response, state: 'HIT' })
    if (pending) {
      totals.coalesced++
      return currentResponse(res, { ...await pending, state: 'MISS' })
    }
    pending = fromBackend(req)
    try {
      const response = await pending
      const policy = String(response.headers['cache-control'])
      const ttl = /\bs-maxage=(\d+)\b/.exec(policy)?.[1]
      if (response.code === 200 && ttl && !policy.includes('no-store')) {
        cache = { response, until: performance.now() + Number(ttl) * 1000 }
      }
      return currentResponse(res, { ...response, state: 'MISS' })
    } finally {
      pending = undefined
    }
  }
  async function handle(req, res) {
    if (!sameSecret(req.headers['x-totorilla-lab'], key)) {
      totals.unauthorized++
      return refuse(res, 403, 'C13 lab credentials required')
    }
    if (totals.requests >= maxRequests || disposed) {
      totals.limitRejected++
      return refuse(res, 429, 'C13 request budget reached')
    }
    totals.requests++
    if (req.method !== 'GET') {
      totals.methodRejected++
      res.setHeader('allow', 'GET')
      return refuse(res, 405, 'GET only')
    }
    if (req.headers.authorization !== undefined || req.headers.cookie !== undefined || req.headers['transfer-encoding'] || Number(req.headers['content-length'] ?? 0) !== 0) {
      totals.methodRejected++
      return refuse(res, 400, 'No account credentials or body allowed')
    }
    const path = req.url
    // Match literal origin-form paths, not equivalent URL normalization or redirect targets.
    if (!(pages.has(path) || path === bundle.path || path === '/__c13_lab' || path === '/api/fauna' || path === '/api/fauna?refresh=1')) {
      totals.routeRejected++
      return refuse(res, 404, 'Not a C13 route')
    }
    routes[path] = (routes[path] ?? 0) + 1
    if (pages.has(path)) return currentResponse(res, { code: 200, type: 'html', body: bundle.html, state: 'BYPASS' })
    if (path === bundle.path) return currentResponse(res, { code: 200, type: 'js', body: bundle.asset, state: 'BYPASS' })
    if (path === '/__c13_lab') return currentResponse(res, { code: 200, type: 'json', body: handshake })
    return catalogue(req, res)
  }
  const app = createServer({ headersTimeout: 8000, requestTimeout: 15000, keepAliveTimeout: 3000, maxHeaderSize: 8192 }, (req, res) => {
    totals.inFlight++
    peak()
    const task = handle(req, res).catch(() => {
      totals.internalErrors++
      if (!res.headersSent) refuse(res, 500, 'C13 fixture error')
      else res.destroy()
    }).finally(() => {
      totals.inFlight--
      handlers.delete(task)
    })
    handlers.add(task)
  })
  app.on('connection', socket => {
    connections.add(socket)
    totals.openConnections = connections.size
    totals.openedConnections++
    totals.peakConnections = Math.max(totals.peakConnections, connections.size)
    socket.once('close', () => {
      connections.delete(socket)
      totals.openConnections = connections.size
    })
  })
  // The server never upgrades or tunnels connections.
  app.on('upgrade', (_req, socket) => socket.destroy())
  app.on('connect', (_req, socket) => socket.destroy())
  try {
    const listening = once(app, 'listening')
    app.listen(0, '127.0.0.1')
    await listening
    origin = 'http://127.0.0.1:' + app.address().port
  } catch (error) {
    await db.close()
    throw error
  }
  retainNetworkGuard()
  initialCpu = process.cpuUsage()
  initialLoop = performance.eventLoopUtilization()
  start = performance.now()
  loopDelay.enable()
  return {
    origin,
    stats() {
      const cpu = process.cpuUsage(initialCpu)
      const rssBytes = process.memoryUsage.rss()
      peakRssBytes = Math.max(peakRssBytes, rssBytes)
      return {
        ...totals, routes: { ...routes }, statuses: { ...statuses },
        cpuMs: (cpu.user + cpu.system) / 1000, rssBytes, peakSampledRssBytes: peakRssBytes,
        eventLoopUtilization: performance.eventLoopUtilization(initialLoop).utilization,
        eventLoopMs: { mean: ms(loopDelay.mean), p95: ms(loopDelay.percentile(95)), max: ms(loopDelay.max) },
        elapsedMs: performance.now() - start, engine, maxRequests, maxBytes, cacheEnabled,
        scope: 'Vite aislado, Node HTTP local, adaptador RPC en proceso, PGlite; no CDN ni Supabase gestionado',
      }
    },
    close() {
      shutdown ??= (async () => {
        disposed = true
        loopDelay.disable()
        try {
          const stopped = new Promise((resolve, reject) => app.close(error => error ? reject(error) : resolve()))
          for (const socket of connections) socket.destroy()
          await stopped
          await Promise.allSettled(handlers)
          await db.close()
        } finally {
          releaseNetworkGuard()
        }
      })()
      return shutdown
    },
  }
}
