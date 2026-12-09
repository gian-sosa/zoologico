// C8: frontend real compilado; API sintética representativa, sin base de datos ni red remota.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, devices } from 'playwright'
import { build, preview } from 'vite'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'

const root = resolve(process.env.SCALE_SOURCE_ROOT || '.')
const target = resolve(process.env.SCALE_OUTPUT || 'artifacts/scale')
const temp = await mkdtemp(join(tmpdir(), 'totorilla-c8-ui-'))
const output = { scope: 'Vite producción, Chromium Pixel 7 emulado, CPU ×4, HTTP loopback; API de catálogo sintética; sin caché ni producción.', samples: [] }
let server, browser
try {
  await mkdir(target, { recursive: true })
  await build({ root, envDir:false, logLevel:'warn', build:{ outDir:temp, emptyOutDir:true },
    define:{ 'import.meta.env.VITE_SUPABASE_URL':'undefined', 'import.meta.env.VITE_SUPABASE_ANON_KEY':'undefined' } })
  server = await preview({ root, configFile:false, envDir:false, logLevel:'error',
    build:{ outDir:temp }, preview:{ host:'127.0.0.1', port:0 } })
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({ executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH })
  output.browser = browser.version()
  const original = seedCatalog.species.find(record => record.slug === 'alpaca')
  assert.ok(original?.enclosureIds.length)
  const records = n => ({
    species:Array.from({length:n}, (_,i) => {
      const id = String(i+1).padStart(4,'0')
      return { ...original, id:'00000000-0000-4000-8000-'+id.padStart(12,'0'), slug:'especie-'+id,
        profile:{...original.profile, slug:'especie-'+id, name:'Especie '+id, aliases:['animal '+id]} }
    }),
    enclosures:seedCatalog.enclosures,
  })
  const runs = process.env.SCALE_SMOKE === '1' ? 1 : 3
  for (const size of [50,250,500,1000]) for (let run=1;run<=runs;run++) {
    const context = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers:'block', reducedMotion:'reduce' })
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    let requests=0, apiRequests=0, instrumentation=0, errors=[], scripts=[], statusErrors=[]
    page.on('request',req => { if (req.url().startsWith(origin+'/')) { requests++; if (req.resourceType()==='script') scripts.push(new URL(req.url()).pathname) } })
    page.on('response',res=>{ if(res.status()>=400) statusErrors.push([res.status(),new URL(res.url()).pathname]) })
    page.on('pageerror',error=>errors.push(error.message))
    try {
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
      const catalog = records(size)
      await context.route('**/*',route => {
        const url = new URL(route.request().url())
        if (url.origin!==origin) return route.abort('blockedbyclient')
        if (url.pathname.startsWith('/_vercel/')) { instrumentation++; return route.fulfill({status:204}) }
        if (url.pathname==='/api/fauna') { apiRequests++; return route.fulfill({json:catalog}) }
        return route.continue()
      })
      const start=performance.now()
      await page.goto(origin+'/explorar#fauna',{waitUntil:'domcontentloaded'})
      const cards=page.locator('.explore-species')
      await page.getByRole('link',{name:'Especie 0001',exact:true}).waitFor()
      const renderMs=performance.now()-start
      const visibleCards=await cards.count()
      const domNodes=await page.locator('*').count()
      const heap=await cdp.send('Runtime.getHeapUsage').catch(()=>null)
      const search=page.getByRole('searchbox',{name:'Buscar por nombre o número'})
      const last='Especie '+String(size).padStart(4,'0')
      const searchStart=performance.now()
      await search.fill(last)
      const match=page.getByRole('link',{name:last,exact:true})
      await match.waitFor()
      assert.equal(await cards.count(),1)
      const searchMs=performance.now()-searchStart
      const filterStart=performance.now()
      await search.fill(String(catalog.enclosures.find(e=>e.id===original.enclosureIds[0]).n))
      await page.getByRole('link',{name:'Especie 0001',exact:true}).waitFor()
      const filterMs=performance.now()-filterStart
      if (size===1000 && run===1) {
        await search.scrollIntoViewIfNeeded()
        await page.screenshot({path:join(target,'directorio-1000.png')})
      }
      const next=page.getByRole('button',{name:'Página siguiente',exact:true})
      const hasPagination=await next.count()>0
      if (hasPagination) {
        await next.click()
        await page.getByRole('link',{name:'Especie 0025',exact:true}).waitFor()
        assert.ok(await cards.count()<=24)
      }
      await search.fill(last)
      const detailStart=performance.now()
      await match.click()
      await page.getByRole('heading',{name:last,exact:true}).waitFor()
      const detailMs=performance.now()-detailStart
      assert.ok(scripts.length>0 && !scripts.some(path=>/AdminDashboardPage|AdminLoginPage|FaunaManager|SpeciesEditor/i.test(path)))
      assert.deepEqual(errors,[])
      assert.deepEqual(statusErrors,[])
      assert.equal(apiRequests,1,'Explorar y la ficha comparten una petición del catálogo')
      if (process.env.SCALE_EXPECT_PAGING==='1') assert.ok(hasPagination && visibleCards<=24)
      output.samples.push({size,run,visibleCards,domNodes,heapUsedBytes:heap?.usedSize??null,
        renderMs,searchMs,filterMs,detailMs,requests,apiRequests,instrumentation,apiPayloadBytes:Buffer.byteLength(JSON.stringify(catalog)),errors,statusErrors,scripts})
      console.log({size,run,visibleCards,domNodes,renderMs,searchMs,filterMs,detailMs,requests})
      await writeFile(join(target,'frontend.json'),JSON.stringify(output,null,2)+'\n')
    } finally { await context.close() }
  }
  // Portada: se ejecuta aparte de las muestras de crecimiento.
  const heroContext=await browser.newContext({ ...devices['Pixel 7'], reducedMotion:'reduce', serviceWorkers:'block' })
  try {
    const hero=await heroContext.newPage()
    const arrivals=[]
    hero.on('request',req=>{ if(req.resourceType()==='image' && req.url().startsWith(origin+'/home/')) arrivals.push(new URL(req.url()).pathname) })
    await heroContext.route('**/*', route => new URL(route.request().url()).origin===origin?route.continue():route.abort('blockedbyclient'))
    await hero.goto(origin+'/',{waitUntil:'load'})
    const group=hero.getByRole('group',{name:'Fotografías de portada'})
    const second=group.getByRole('button',{ name:/^Ver fotografía 2/ })
    await second.waitFor()
    const initial=arrivals.slice()
    const secondPath='/home/bienvenida1.webp'
    if(process.env.SCALE_EXPECT_PAGING==='1') assert.ok(!initial.includes(secondPath),'Movimiento reducido no debe pedir la segunda imagen')
    await second.click()
    await hero.waitForFunction(() => document.querySelector('.home-hero-image.is-base')?.getAttribute('src')?.endsWith('bienvenida1.webp'))
    assert.ok(arrivals.includes(secondPath))
    await group.getByRole('button',{ name:/^Ver fotografía 1/ }).click()
    await hero.waitForFunction(() => document.querySelector('.home-hero-image.is-base')?.getAttribute('src')?.endsWith('bienvenida.webp'))
    output.heroMedia={initial,afterControls:arrivals,manualSelection:true}
    await writeFile(join(target,'frontend.json'),JSON.stringify(output,null,2)+'\n')
  } finally { await heroContext.close() }
} finally {
  await browser?.close()
  if(server) await new Promise((done,reject)=>server.httpServer.close(err=>err?reject(err):done()))
  await rm(temp,{recursive:true,force:true})
}
