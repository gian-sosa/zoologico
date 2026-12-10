import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importTs } from './helpers/import-ts.mjs'

const reactUrl = 'data:text/javascript,' + encodeURIComponent(`
  export let cleanup
  export function useEffect(effect) { cleanup = effect() }
  export function useSyncExternalStore(_sub, get) { return get() }
`)
const seed = 'data:text/javascript,' + encodeURIComponent(`
  export const seedCatalog = { species: [{ slug: "seed", publication: "published" }], enclosures: [] }
`)
const fakeAuth = 'data:text/javascript,' + encodeURIComponent(`
  export function getSupabase() {
    return { auth: { getSession: async () => ({ data: { session: { access_token: "sesion-sintetica" } }, error: null }) } }
  }
`)
const moduleUrl = new URL('../src/features/catalog/catalog.store.ts', import.meta.url)
const catalog = (slug, ...statuses) => ({
  species: slug === null ? [] : [{ slug, publication: 'published' }, ...statuses.map(publication => ({ slug: publication, publication }))],
  enclosures: [],
})
const response = (slug, ...statuses) => Response.json(catalog(slug, ...statuses))
const names = store => store.getCatalogSnapshot().data.species.map(row => row.slug)
const flush = () => new Promise(resolve => setImmediate(resolve))

async function fixture(t, run) {
  let now = 1_000
  const oldNow = Date.now
  const oldFetch = globalThis.fetch
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const pending = []
  const seen = []
  const effects = new Map()
  const timers = new Map()
  const store = await importTs(moduleUrl, { react: reactUrl, '../../shared/supabase': fakeAuth, './catalog.seed': seed + '#' + encodeURIComponent(t.name) })
  t.after(() => {
    Date.now = oldNow
    globalThis.fetch = oldFetch
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else delete globalThis.window
  })
  Date.now = () => now
  globalThis.fetch = (url, options) => {
    const request = { url, method: options.method, cache: options.cache, headers: options.headers }
    seen.push(request)
    return new Promise((resolve, reject) => pending.push({ ...request, resolve, reject }))
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    addEventListener: (name, handler) => effects.set(name, handler),
    removeEventListener: (name, handler) => { if (effects.get(name) === handler) effects.delete(name) },
    setInterval: (handler, ms) => { timers.set(1, { handler, ms }); return 1 },
    clearInterval: id => timers.delete(id),
  } })
  return run({ store, seen, next: () => pending.shift(), effects, timers, advance: ms => { now += ms } })
}

test('C11-CA1 catálogo: reloj de 60 s, foco e intervalo comparten vuelo y desmontaje limpia efectos', async t => fixture(t, async ({ store, seen, next, effects, timers, advance }) => {
  store.useCatalog()
  assert.equal(seen.length, 1)
  assert.equal(seen[0].cache, 'default')
  assert.equal(timers.get(1).ms, 60_000)
  effects.get('focus')()
  timers.get(1).handler()
  assert.equal(seen.length, 1)
  next().resolve(response('primero'))
  await flush()
  assert.deepEqual(names(store), ['primero'])
  advance(59_999)
  effects.get('focus')()
  timers.get(1).handler()
  assert.equal(seen.length, 1)
  advance(1)
  timers.get(1).handler()
  effects.get('focus')()
  assert.equal(seen.length, 2)
  next().resolve(response('segundo'))
  await flush()
  assert.deepEqual(names(store), ['segundo'])
  const { cleanup } = await import(reactUrl)
  cleanup()
  assert.equal(effects.size, 0)
  assert.equal(timers.size, 0)
}))

test('C11-CA1 catálogo: un error invalida la frescura, conserva el snapshot conocido y se recupera', async t => fixture(t, async ({ store, next }) => {
  const first = store.refreshCatalog(false)
  next().resolve(Response.json({ code: 'CATALOG_NOT_READY' }, { status: 503 }))
  await first
  assert.equal(store.getCatalogSnapshot().source, 'seed')
  const load = store.refreshCatalog(false)
  next().resolve(response('confirmado'))
  await load
  const failed = store.refreshCatalog()
  next().reject(new TypeError('red local caída'))
  await failed
  assert.equal(store.getCatalogSnapshot().source, 'error')
  assert.deepEqual(names(store), ['confirmado'])
  const recovery = store.refreshCatalog(false)
  next().resolve(response('recuperado'))
  await recovery
  assert.equal(store.getCatalogSnapshot().source, 'database')
  assert.equal(store.getCatalogSnapshot().error, '')
  assert.deepEqual(names(store), ['recuperado'])
}))

test('C11-CA2 catálogo: guardar aparta el vuelo viejo, filtra privados y sortea el edge todavía viejo', async t => fixture(t, async ({ store, seen, next, advance }) => {
  const first = store.refreshCatalog(false)
  const oldRead = next()
  const saving = store.saveCatalogChange({ action: 'fixture' })
  await flush()
  const write = next()
  assert.equal(write.method, 'POST')
  assert.equal(write.cache, 'no-store')
  assert.match(write.url, /\?admin=1$/)
  write.resolve(response('confirmado', 'draft', 'archived'))
  assert.equal((await saving).species.length, 3, 'el panel sigue recibiendo su vista administrativa')
  assert.deepEqual(names(store), ['confirmado'])

  const auto = store.refreshCatalog(false)
  assert.notEqual(auto, first, 'un GET iniciado antes de guardar no responde por la lectura nueva')
  const newRead = next()
  assert.equal(newRead.cache, 'no-store', 'el borde anterior no debe recibir otra lectura elegible')
  assert.match(newRead.url, /\?refresh=/)
  oldRead.resolve(response('obsoleto'))
  await first
  assert.deepEqual(names(store), ['confirmado'])
  assert.equal(store.refreshCatalog(false), auto, 'el finally viejo no libera el vuelo nuevo')
  newRead.resolve(response('confirmado'))
  await auto
  assert.equal(seen.length, 3)
  advance(60_000)
  const publicRead = store.refreshCatalog(false)
  const afterExpiry = next()
  assert.equal(afterExpiry.cache, 'default')
  assert.equal(seen.length, 4)
  afterExpiry.resolve(response('confirmado'))
  await publicRead
}))

test('C11-CA2 catálogo: refresh explícito supera un GET normal y no lo revierte una llegada tardía', async t => fixture(t, async ({ store, next, seen }) => {
  const normal = store.refreshCatalog(false)
  const oldRead = next()
  const explicit = store.refreshCatalog()
  assert.notEqual(explicit, normal, 'el refresh no se absorbe en una lectura normal')
  const fresh = next()
  assert.match(fresh.url, /\?refresh=/)
  assert.equal(fresh.cache, 'no-store')
  assert.equal(store.refreshCatalog(), explicit)
  fresh.resolve(response('actual'))
  await explicit
  oldRead.resolve(response('obsoleto'))
  await normal
  assert.deepEqual(names(store), ['actual'])
  assert.equal(seen.length, 2)
}))

test('C11-CA2 catálogo: durante los 60 s posteriores al guardado no reincorpora la copia del edge', async t => fixture(t, async ({ store, next, advance }) => {
  const saving = store.saveCatalogChange({ action: 'fixture' })
  await flush()
  next().resolve(response('confirmado', 'draft', 'archived'))
  await saving
  assert.deepEqual(names(store), ['confirmado'])

  // El doble sirve la copia anterior solo cuando la petición permite caché.
  const refreshing = store.refreshCatalog(false)
  const immediate = next()
  immediate.resolve(immediate.cache === 'default' ? response('obsoleto') : response('confirmado'))
  await refreshing
  assert.deepEqual(names(store), ['confirmado'], 'la lectura automática no revierte el guardado')

  advance(59_999)
  const explicit = store.refreshCatalog()
  next().reject(new TypeError('red local caída'))
  await explicit
  assert.deepEqual(names(store), ['confirmado'])
  const retry = store.refreshCatalog(false)
  const ignoreEdge = next()
  assert.equal(ignoreEdge.cache, 'no-store', 'la recuperación antes del vencimiento también omite el borde')
  ignoreEdge.resolve(response('confirmado'))
  await retry
  advance(60_000)
  const normal = store.refreshCatalog(false)
  const eligible = next()
  assert.equal(eligible.cache, 'default')
  eligible.resolve(response('confirmado'))
  await normal
}))
