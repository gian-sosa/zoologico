import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importTs } from './helpers/import-ts.mjs'
const store=await importTs(new URL('../src/features/catalog/catalog.store.ts',import.meta.url),{'../../shared/supabase':'data:text/javascript,export const getSupabase=()=>null','./catalog.seed':new URL('../src/features/catalog/catalog.seed.ts',import.meta.url).href})

test('catálogo público: fallback solo antes de migrar, lecturas compartidas y nunca resucita eliminados tras perder conexión',async()=>{
  const oldFetch=globalThis.fetch
  try {
    globalThis.fetch=async()=>Response.json({error:'Not ready',code:'CATALOG_NOT_READY'},{status:503})
    await store.refreshCatalog();assert.equal(store.getCatalogSnapshot().source,'seed');assert.equal(store.getCatalogSnapshot().data.species.length,57)
    let finish;let reads=0
    globalThis.fetch=()=>{reads++;return new Promise(resolve=>{finish=resolve})}
    const one=store.refreshCatalog(),two=store.refreshCatalog();assert.equal(one,two);assert.equal(reads,1)
    finish(Response.json({species:[],enclosures:[]}));await one
    assert.equal(store.getCatalogSnapshot().source,'database');assert.equal(store.getCatalogSnapshot().data.species.length,0)
    globalThis.fetch=async()=>{throw new Error('Offline')}
    await store.refreshCatalog();assert.equal(store.getCatalogSnapshot().source,'error');assert.equal(store.getCatalogSnapshot().data.species.length,0)
    globalThis.fetch=async()=>Response.json({error:'Not ready',code:'CATALOG_NOT_READY'},{status:503})
    await store.refreshCatalog();assert.equal(store.getCatalogSnapshot().source,'error');assert.equal(store.getCatalogSnapshot().data.species.length,0)
  }finally{globalThis.fetch=oldFetch}
})

test('catálogo: errores legibles para red, API estática, permisos y respuestas inválidas',async()=>{
  const oldFetch=globalThis.fetch
  try {
    globalThis.fetch=async()=>{throw new TypeError('Failed to fetch')}
    await assert.rejects(store.catalogRequest(),/Revisa tu conexión/)
    await assert.rejects(store.catalogRequest('POST',{action:'test'}),/No se pudo confirmar el guardado/)
    globalThis.fetch=async()=>new Response('<html>SPA</html>',{headers:{'content-type':'text/html'}})
    await assert.rejects(store.catalogRequest(),error=>error.code==='CATALOG_API_UNAVAILABLE'&&error.message.includes('npm run dev'))
    globalThis.fetch=async()=>Response.json({error:'Acceso denegado'},{status:403})
    await assert.rejects(store.catalogRequest(),error=>error.status===403&&error.code===undefined)
    globalThis.fetch=async()=>Response.json(null)
    await assert.rejects(store.catalogRequest(),/Respuesta de catálogo inválida/)
  }finally{globalThis.fetch=oldFetch}
})

test('catálogo: reutiliza datos frescos, vence a los 60 s y permite actualización forzada',async()=>{
  const oldFetch=globalThis.fetch,oldNow=Date.now
  let now=100000,reads=0
  const requests=[]
  try {
    Date.now=()=>now
    globalThis.fetch=async(url,options)=>{
      reads++;requests.push({url,cache:options.cache})
      return Response.json({species:[],enclosures:[]})
    }
    await store.refreshCatalog(false)
    assert.equal(reads,1)
    assert.equal(requests[0].cache,'default')
    now+=59999
    await store.refreshCatalog(false)
    assert.equal(reads,1)
    now++
    await store.refreshCatalog(false)
    assert.equal(reads,2)
    await store.refreshCatalog()
    assert.equal(reads,3)
    assert.match(requests[2].url,/\?refresh=/)
    assert.equal(requests[2].cache,'no-store')
  } finally {globalThis.fetch=oldFetch;Date.now=oldNow}
})
