// Navegador + Vite + API Node + SDK Supabase + PostgreSQL (PGlite).
// Solo catálogo de lectura. El adaptador HTTP local no emula Auth, Storage ni el CDN.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { createServer as createHttpServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { chromium } from 'playwright'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createServer as createViteServer } from 'vite'
import { localApiPlugin } from '../server/vite-api.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const loopback = '127.0.0.1'
const fixtureKey = 'e2e-local-only'
const publishedSlug = 'alpaca'
const publishedName = 'Alpaca, ficha de prueba SQL'
const draftSlug = 'vizcacha'
const apiPath = '/api/fauna'
const rpcPath = '/rest/v1/rpc/zoo_catalog_read'
const evidence = process.env.TEST_SCREENSHOT_DIR
const envKeys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
const originalEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]))
const db = new PGlite()
let browser, vite, rpc
let reads = 0

async function seed() {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create schema private; grant usage on schema private to service_role;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
  `)
  for (const file of ['20261027200802_fauna_cms.sql', '20261027200815_fauna_initial_catalog.sql']) {
    await db.exec(await readFile(new URL('../supabase/migrations/' + file, import.meta.url), 'utf8'))
  }
  assert.equal((await db.query('select count(*)::int as count from public.zoo_species')).rows[0].count, 57)
  const edit = await db.query(`update public.zoo_species
    set profile = jsonb_set(profile, '{name}', to_jsonb($1::text))
    where slug = $2 and publication = 'published' returning slug`, [publishedName, publishedSlug])
  assert.equal(edit.rows[0]?.slug, publishedSlug)
  const draft = await db.query(`update public.zoo_species set publication = 'draft'
    where slug = $1 and publication = 'published' returning slug`, [draftSlug])
  assert.equal(draft.rows[0]?.slug, draftSlug)
}

function reply(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function handleRpc(req, res) {
  try {
    if (req.method !== 'POST' || req.url !== rpcPath) return reply(res, 404, { code: 'fixture-not-found' })
    if (req.headers.apikey !== fixtureKey) return reply(res, 403, { code: 'fixture-key-required' })
    let body = ''
    for await (const bytes of req) {
      body += bytes.toString()
      if (body.length > 1024) return reply(res, 413, { code: 'fixture-body-limit' })
    }
    assert.deepEqual(JSON.parse(body), { p_admin: false })
    const result = await db.transaction(async tx => {
      await tx.exec('set local role service_role')
      return tx.query('select public.zoo_catalog_read($1) as catalog', [false])
    })
    reads++
    reply(res, 200, result.rows[0].catalog)
  } catch (error) {
    console.error('Falló el adaptador local de catálogo:', error.message)
    if (!res.headersSent) reply(res, 500, { code: 'fixture-rpc-error' })
    else res.end()
  }
}

async function verifyPage(base, slug, heading, screenshot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  try {
    // No interceptamos ni sustituimos la API: la petición cruza HTTP por loopback.
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== base) return route.abort()
      if (url.pathname.startsWith('/api/') && (url.pathname !== apiPath || route.request().method() !== 'GET')) return route.abort()
      return route.continue()
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const before = reads
    const response = page.waitForResponse(value => {
      const url = new URL(value.url())
      return url.origin === base && url.pathname === apiPath && value.request().method() === 'GET'
    })
    const [api] = await Promise.all([response, page.goto(base + '/fauna/' + slug, { waitUntil: 'domcontentloaded' })])
    assert.equal(api.status(), 200)
    const catalog = await api.json()
    assert.equal(catalog.enclosures.length, 57)
    assert.equal(catalog.species.length, 56)
    assert.equal(catalog.species.find(row => row.slug === publishedSlug)?.profile.name, publishedName)
    assert.ok(!catalog.species.some(row => row.slug === draftSlug), 'La API pública no debe enviar el borrador')
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor()
    assert.equal(reads, before + 1)
    assert.deepEqual(errors, [], 'No debe haber excepciones JavaScript sin tratar')
    if (evidence) await page.screenshot({ path: join(evidence, screenshot) })
    return api.request().timing().responseEnd
  } finally {
    await context.close()
  }
}

try {
  await seed()
  if (evidence) await mkdir(evidence, { recursive: true })
  rpc = createHttpServer(handleRpc)
  const listening = once(rpc, 'listening')
  rpc.listen(0, loopback)
  await listening

  // Aun con un .env de trabajo, este proceso solo apunta al adaptador efímero.
  process.env.SUPABASE_URL = `http://${loopback}:${rpc.address().port}`
  process.env.SUPABASE_SERVICE_ROLE_KEY = fixtureKey
  vite = await createViteServer({
    configFile: false,
    envDir: false,
    root,
    plugins: [react(), tailwindcss(), localApiPlugin({})],
    server: { host: loopback, port: 0 },
  })
  await vite.listen()
  const base = `http://${loopback}:${vite.httpServer.address().port}`
  const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  browser = await chromium.launch(executablePath ? { executablePath } : {})

  const publishedMs = await verifyPage(base, publishedSlug, publishedName, 'e2e-fauna-publicada.png')
  const draftMs = await verifyPage(base, draftSlug, 'Página no encontrada', 'e2e-fauna-borrador.png')
  const displayMs = ms => ms >= 0 ? ms.toFixed(1) + ' ms' : 'no disponible'
  console.log(`Tiempo HTTP observado con una petición por flujo: publicada ${displayMs(publishedMs)}; borrador ${displayMs(draftMs)}. Es una observación local, no una prueba de carga.`)
  console.log(`PASS E2E RV-06: React → HTTP → API real → SDK Supabase → RPC local → PostgreSQL PGlite. ${reads} lecturas, ficha publicada visible y borrador ausente. Sin Auth/Storage/CDN ni conexiones remotas.`)
} finally {
  try {
    await browser?.close()
  } finally {
    try {
      await vite?.close()
    } finally {
      if (rpc?.listening) await new Promise(resolve => rpc.close(resolve))
      for (const key of envKeys) {
        if (originalEnv[key] === undefined) delete process.env[key]
        else process.env[key] = originalEnv[key]
      }
      await db.close()
    }
  }
}
