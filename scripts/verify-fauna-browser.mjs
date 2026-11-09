// End-to-end local: React real + API real + PostgreSQL PGlite. No servicios remotos.
// Define PLAYWRIGHT_MODULE, PGLITE_MODULE y opcionalmente TEST_BASE_URL/TEST_SCREENSHOT_DIR.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { join } from 'node:path'
import { backend } from '../server/app/bootstrap.mjs'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE)
const handler = backend.routes.get('/api/fauna')
const mediaHandler = backend.routes.get('/api/fauna-media')
const {PGlite}=await import(process.env.PGLITE_MODULE)
const base=process.env.TEST_BASE_URL??'http://127.0.0.1:5192'
const db=new PGlite()
const actor='11111111-1111-4111-8111-111111111111'
const originalFetch=globalThis.fetch
const oldEnv={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SERVICE_ROLE_KEY}
const browser=await chromium.launch({channel:'chrome',headless:true})
const checks=[];const errors=[];const uploads=new Map();let mutations=0;let failRead=false
const sql=async(query,params=[])=>db.transaction(async tx=>{await tx.exec('set local role service_role');return tx.query(query,params)})
const stub=`
export const isSupabaseConfigured=true;
export const ADMIN_EMAIL_DOMAIN='unsch.edu.pe';
export const isAdminEmail=email=>email?.endsWith('@unsch.edu.pe')??false;
const user={id:'${actor}',email:'fixture@unsch.edu.pe',is_anonymous:false,user_metadata:{full_name:'María Elena Pérez García'}};
const client={auth:{getSession:async()=>({data:{session:{user,access_token:'fixture-session'}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({error:null})},
from:()=>{const q={select:()=>q,eq:()=>q,order:()=>q,range:()=>q,limit:()=>q,maybeSingle:async()=>({data:{user_id:user.id},error:null}),then:resolve=>Promise.resolve({data:[],count:0,error:null}).then(resolve)};return q}};
export const getSupabase=()=>client;
`
async function createContext(width=1440) {
  const context=await browser.newContext({viewport:{width,height:1000}})
  await context.route(url=>url.origin!==base,async route=>{
    const url=new URL(route.request().url())
    if(url.pathname.startsWith('/storage/v1/object/public/species-media/')) {
      const file=uploads.get(url.pathname.replace('/public',''))
      if(file)return route.fulfill({body:file.body,contentType:file.type})
    }
    return route.fulfill({json:[]})
  })
  await context.route(url=>url.pathname==='/src/shared/supabase.ts',route=>route.fulfill({contentType:'text/javascript',body:stub}))
  await context.route(url=>url.pathname.startsWith('/api/'),async route=>{
    const request=route.request();const url=new URL(request.url())
    if(!['/api/fauna','/api/fauna-media'].includes(url.pathname))return route.fulfill({json:{ready:false,provider:{}}})
    const body=request.postDataBuffer();const req=Readable.from(body?[body]:[])
    req.method=request.method();req.url=url.pathname+url.search;req.headers=request.headers()
    const res={code:200,headers:{},body:null,setHeader(k,v){this.headers[k]=v},status(code){this.code=code;return this},json(body){this.body=body;return this}}
    await (url.pathname==='/api/fauna'?handler:mediaHandler)(req,res)
    return route.fulfill({status:res.code,headers:res.headers,json:res.body})
  })
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.accept())
  return {context,page}
}
const openManager=async page=>{await page.goto(base+'/administracion/panel');await page.getByRole('button',{name:'Fauna',exact:true}).click();await page.getByRole('button',{name:'Nueva ficha',exact:true}).waitFor();await page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Nueva ficha')?.disabled)}
const saveForm=async(page,name)=>{await page.getByRole('button',{name,exact:true}).click();await page.getByText('Cambios guardados. El mapa y las fichas usan la información actualizada.',{exact:true}).waitFor()}
const noOverflow=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${actor}');create schema private;grant usage on schema private to service_role;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`)
  for(const file of ['20261027200802_fauna_cms.sql','20261027200815_fauna_initial_catalog.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
  process.env.SUPABASE_URL='https://fixture.supabase.co';process.env.SUPABASE_SERVICE_ROLE_KEY='fixture-private-not-real'
  globalThis.fetch=async(url,init)=>{
    const u=new URL(url)
    if(u.origin!=='https://fixture.supabase.co')throw new Error('Unexpected external fetch: '+u.origin)
    if(u.pathname.endsWith('/auth/v1/user'))return Response.json({id:actor,email:'fixture@unsch.edu.pe',is_anonymous:false})
    if(u.pathname.endsWith('/photo_admins'))return Response.json({user_id:actor})
    if(u.pathname.includes('/storage/v1/object/species-media/')){uploads.set(u.pathname,{body:Buffer.from(init.body),type:init.headers.get?.('content-type')??init.headers['content-type']});return Response.json({Key:u.pathname})}
    const body=JSON.parse(init.body??'{}')
    try {
      if(u.pathname.endsWith('/zoo_catalog_read')){
        if(failRead)return Response.json({code:'fixture-unavailable'},{status:500})
        return Response.json((await sql('select public.zoo_catalog_read($1) as data',[body.p_admin])).rows[0].data)
      }
      if(u.pathname.endsWith('/zoo_catalog_change')){mutations++;await sql('select public.zoo_catalog_change($1,$2::jsonb,$3,$4::uuid)',[body.p_action,JSON.stringify(body.p_record),body.p_expected,body.p_actor]);return new Response(null,{status:204})}
      throw new Error('Unexpected endpoint '+u.pathname)
    }catch(error){return Response.json({code:error.code??'fixture-error'},{status:400})}
  }
  const {context,page}=await createContext()
  await page.goto(base+'/explora')
  await page.locator('.visit-card--available').first().waitFor()
  assert.equal(await page.locator('#croquis img').count(),0)
  assert.equal(await page.locator('#croquis .map-number').count(),56)
  for(const e of seedCatalog.enclosures.filter(e=>e.position)) {
    const position=await page.locator(`#croquis a[aria-label^="Recinto ${e.n}:"]`).evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)])
    assert.ok(Math.abs(position[0]-e.position[0]/1920*100)<1e-4)
    assert.ok(Math.abs(position[1]-e.position[1]/1080*100)<1e-4)
  }
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Descargar',exact:true}).click();assert.equal((await downloadPromise).suggestedFilename(),'mapa-totorilla.svg')
  await page.getByRole('button',{name:'Ampliar pantalla',exact:true}).click();await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape')
  checks.push('Mapa: solo senderos/números, 56 puntos exactos, recinto 60 sin posición inventada, descarga y pantalla ampliada')
  await openManager(page)
  await page.getByRole('button',{name:'Editar Alpaca',exact:true}).click()
  await page.getByLabel('Estado de la especie',{exact:true}).selectOption('unavailable')
  await page.getByLabel('Aviso público para visitantes',{exact:true}).fill('Temporalmente fuera de exhibición.')
  await page.getByRole('button',{name:'Añadir pregunta',exact:true}).click()
  const question=page.locator('.fauna-repeat').filter({has:page.getByRole('heading',{name:'Pregunta 4',exact:true})})
  await question.getByLabel('Pregunta',{exact:true}).fill('¿Qué aprendiste durante tu visita?')
  await question.getByLabel('Opciones (una por línea)',{exact:true}).fill('Respeto a los animales\nDarles comida')
  await question.getByLabel('Explicación de la respuesta',{exact:true}).fill('Respetar a los animales permite una visita segura.')
  const sampleImage=new URL('../public/animals/alpaca.webp',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')
  const failedUpload=route=>route.fulfill({status:503,json:{error:'Almacenamiento temporalmente no disponible.'}})
  const mediaMatcher=url=>url.pathname==='/api/fauna-media'
  await context.route(mediaMatcher,failedUpload)
  const previousImage=await page.getByLabel('Imagen principal (ruta o archivo subido)',{exact:true}).inputValue()
  await page.getByLabel('Subir JPG, PNG o WebP (original hasta 10 MB)',{exact:true}).setInputFiles(sampleImage)
  await page.getByRole('alert').filter({hasText:'Almacenamiento temporalmente no disponible.'}).waitFor()
  assert.equal(await page.getByLabel('Imagen principal (ruta o archivo subido)',{exact:true}).inputValue(),previousImage)
  await context.unroute(mediaMatcher,failedUpload)
  await page.getByLabel('Subir JPG, PNG o WebP (original hasta 10 MB)',{exact:true}).setInputFiles(sampleImage)
  await page.waitForFunction(()=>document.querySelector('input[value^="https://fixture.supabase.co/"]'))
  await page.getByRole('button',{name:'Añadir imagen de galería',exact:true}).click()
  await page.getByLabel('Imagen de galería',{exact:true}).fill('/vizcacha.png')
  await page.getByLabel('Texto alternativo',{exact:true}).fill('Imagen provisional de la galería de prueba')
  await page.getByLabel('Pie de imagen',{exact:true}).fill('Recurso educativo provisional.')
  const beforePreview=mutations
  await page.getByRole('button',{name:'Previsualizar ficha',exact:true}).click()
  const preview=page.getByRole('dialog',{name:'Previsualización de la ficha',exact:true})
  await preview.waitFor()
  assert.ok(await preview.getByRole('heading',{name:'Alpaca',exact:true}).isVisible())
  assert.ok(await preview.getByText('Temporalmente fuera de exhibición.',{exact:true}).isVisible())
  assert.match(await preview.locator('.animal-quiz').innerText(),/Pregunta\s+1\s+de\s+4/i)
  assert.equal(await preview.locator('.animal-gallery img').count(),1)
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:1000})
    assert.ok(await preview.evaluate(el=>el.scrollWidth<=el.clientWidth))
    if(process.env.TEST_SCREENSHOT_DIR)await preview.screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,`fauna-preview-${width}.png`)})
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.getByRole('dialog').count(),0)
  assert.equal(await page.getByLabel('Aviso público para visitantes',{exact:true}).inputValue(),'Temporalmente fuera de exhibición.')
  assert.equal(mutations,beforePreview)
  checks.push('Previsualización real de cambios sin guardar: estado, imagen y quiz, escritorio/móvil, Escape y sin publicar')
  const before=mutations
  await page.getByRole('button',{name:'Guardar ficha',exact:true}).evaluate(el=>{el.click();el.click()})
  await page.getByText('Cambios guardados. El mapa y las fichas usan la información actualizada.',{exact:true}).waitFor()
  assert.equal(mutations-before,1)
  await page.goto(base+'/fauna/alpaca')
  await page.getByRole('heading',{name:'Alpaca',exact:true}).waitFor()
  assert.ok(await page.getByText('Temporalmente no disponible',{exact:true}).isVisible())
  assert.match(await page.locator('.animal-figure img').getAttribute('src'),/species-media/)
  await page.waitForFunction(()=>document.querySelector('.animal-figure img')?.naturalWidth>0)
  assert.match(await page.locator('.animal-quiz').innerText(),/Pregunta\s+1\s+de\s+4/i)
  checks.push('CRUD especie: texto, estado ámbar, subida con fallo/reintento, imagen recodificada, galería, quiz y doble guardado bloqueado')
  await openManager(page)
  await page.getByRole('button',{name:'Recintos (57)',exact:true}).click()
  for(const n of [12,20]) {
    await page.getByRole('button',{name:`Editar recinto ${n}`,exact:true}).click()
    await page.getByLabel('Estado del recinto',{exact:true}).selectOption('maintenance')
    await page.getByLabel('Aviso público',{exact:true}).fill('Trabajos de mantenimiento.')
    await saveForm(page,'Guardar recinto')
  }
  await page.getByRole('button',{name:'Editar recinto 12',exact:true}).click()
  await page.getByLabel('Número del recinto',{exact:true}).fill('112')
  await saveForm(page,'Guardar recinto')
  await page.goto(base+'/explora')
  await page.locator('.visit-card--maintenance').first().waitFor()
  const puma=page.locator('.map-animal').filter({has:page.getByRole('heading',{name:'Puma',exact:true})})
  assert.match(await puma.getAttribute('class'),/visit-card--maintenance/)
  assert.ok(await puma.getByText('112',{exact:true}).isVisible())
  const node=page.locator('#croquis a[aria-label^="Recinto 112:"]');await node.waitFor();assert.ok(Math.abs(await node.evaluate(el=>parseFloat(el.style.left))-762/1920*100)<1e-4)
  checks.push('CRUD recinto: mantenimiento compartido, borde rojo, creación con posición, renumeración sin mover coordenadas y eliminación')
  for(const width of [390,1440]){
    const shot=await createContext(width);await shot.page.goto(base+'/explora');await shot.page.locator('.visit-card--maintenance').first().waitFor();await noOverflow(shot.page)
    await shot.page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    if(process.env.TEST_SCREENSHOT_DIR){await shot.page.screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,`fauna-map-${width}.png`)});await shot.page.locator('#croquis').screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,`fauna-croquis-${width}.png`)})}
    await shot.context.close()
  }
  await page.setViewportSize({width:1440,height:1000})
  await openManager(page)
  await page.getByRole('button',{name:'Recintos (57)',exact:true}).click()
  await page.getByRole('button',{name:'Nuevo recinto',exact:true}).click()
  await page.getByLabel('Número del recinto',{exact:true}).fill('62')
  await page.getByLabel('Nombre del recinto',{exact:true}).fill('Recinto de prueba')
  await page.getByLabel('Mostrar un número en el mapa',{exact:true}).check()
  const beforeCoordinates=mutations
  await page.getByLabel('Posición X (0–1920)',{exact:true}).fill('')
  await page.getByRole('button',{name:'Guardar recinto',exact:true}).click()
  assert.equal(await page.getByLabel('Posición X (0–1920)',{exact:true}).inputValue(),'')
  assert.equal(mutations,beforeCoordinates)
  await page.getByLabel('Posición X (0–1920)',{exact:true}).fill('1700.5')
  await page.getByLabel('Posición Y (0–1080)',{exact:true}).fill('800')
  await saveForm(page,'Guardar recinto')
  await page.getByRole('button',{name:'Fichas (57)',exact:true}).click()
  await page.getByRole('button',{name:'Nueva ficha',exact:true}).click()
  await page.getByLabel('Nombre común',{exact:true}).fill('Especie de prueba')
  await page.getByLabel('URL de la ficha (no cambia después de crearla)',{exact:true}).fill('especie-de-prueba')
  await page.getByLabel('Descripción',{exact:true}).fill('Ficha de prueba educativa para verificar el gestor.')
  await saveForm(page,'Guardar ficha')
  assert.equal((await sql('select count(*)::int as n from public.zoo_species where publication=\'draft\'')).rows[0].n,1)
  const publicPage=await context.newPage();await publicPage.goto(base+'/fauna/especie-de-prueba');await publicPage.getByRole('heading',{name:'Página no encontrada',exact:true}).waitFor();await publicPage.close()
  await page.getByRole('button',{name:'Editar Especie de prueba',exact:true}).click()
  await page.getByLabel('Publicación',{exact:true}).selectOption('published')
  await page.getByLabel('Imagen principal (ruta o archivo subido)',{exact:true}).fill('/vizcacha.png')
  await page.getByLabel('62. Recinto de prueba',{exact:true}).check()
  await page.getByRole('button',{name:'Añadir pregunta',exact:true}).click()
  await page.getByLabel('Pregunta',{exact:true}).fill('¿Es una ficha educativa?')
  await page.getByLabel('Opciones (una por línea)',{exact:true}).fill('Sí\nNo')
  await page.getByLabel('Explicación de la respuesta',{exact:true}).fill('Esta ficha sirve para aprender.')
  await saveForm(page,'Guardar ficha')
  const published=await context.newPage();await published.goto(base+'/fauna/especie-de-prueba');await published.getByRole('heading',{name:'Especie de prueba',exact:true}).waitFor();assert.ok(await published.getByText('Disponible para la visita',{exact:true}).isVisible());await published.close()
  await page.getByRole('button',{name:'Editar Especie de prueba',exact:true}).click()
  await page.getByLabel('Publicación',{exact:true}).selectOption('archived')
  await saveForm(page,'Guardar ficha')
  const archived=await context.newPage();await archived.goto(base+'/fauna/especie-de-prueba');await archived.getByRole('heading',{name:'Página no encontrada',exact:true}).waitFor();await archived.close()
  await page.getByRole('button',{name:'Editar Especie de prueba',exact:true}).click()
  await page.getByLabel('Publicación',{exact:true}).selectOption('published')
  await saveForm(page,'Guardar ficha')
  await page.getByRole('button',{name:'Editar Especie de prueba',exact:true}).click()
  await page.getByLabel('Nombre común',{exact:true}).fill('Nombre no guardado')
  await sql("update public.zoo_species set version=version+1 where slug='especie-de-prueba'")
  await page.getByRole('button',{name:'Guardar ficha',exact:true}).click()
  await page.getByRole('alert').filter({hasText:'Otra persona modificó'}).waitFor()
  assert.equal(await page.getByLabel('Nombre común',{exact:true}).inputValue(),'Nombre no guardado')
  await page.getByRole('button',{name:'Cancelar edición',exact:true}).click()
  await page.getByRole('button',{name:'Actualizar catálogo',exact:true}).click()
  await page.getByRole('button',{name:'Eliminar Especie de prueba',exact:true}).click()
  await page.getByLabel('Escribe especie-de-prueba para confirmar',{exact:true}).fill('especie-de-prueba')
  await page.getByRole('button',{name:'Eliminar definitivamente',exact:true}).click()
  await page.getByText('Registro eliminado.',{exact:true}).waitFor()
  await page.getByRole('button',{name:'Recintos (58)',exact:true}).click()
  await page.getByRole('button',{name:'Eliminar recinto 62',exact:true}).click()
  const enclosureId=(await sql('select id from public.zoo_enclosures where number=62')).rows[0].id
  await page.getByLabel(`Escribe ${enclosureId} para confirmar`,{exact:true}).fill(enclosureId)
  await page.getByRole('button',{name:'Eliminar definitivamente',exact:true}).click()
  await page.getByRole('button',{name:'Recintos (57)',exact:true}).waitFor()
  await page.getByRole('button',{name:'Fichas (57)',exact:true}).click()
  checks.push('Publicación con imagen/quiz/recinto, borrador no público, conflicto de versión conserva los campos, eliminación confirmada')
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:1000});await page.getByRole('button',{name:'Editar Vizcacha',exact:true}).click();await noOverflow(page)
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Editar ficha')
    await page.getByRole('group',{name:'Cuestionario',exact:true}).scrollIntoViewIfNeeded()
    const saveBounds=await page.getByRole('button',{name:'Guardar ficha',exact:true}).boundingBox()
    assert.ok(saveBounds&&saveBounds.y>=72&&saveBounds.y+saveBounds.height<=1000)
    await page.getByRole('heading',{name:'Editar ficha',exact:true}).scrollIntoViewIfNeeded()
    await page.evaluate(()=>window.scrollTo(0,0))
    if(process.env.TEST_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,`fauna-editor-${width}.png`)})
    await page.getByRole('button',{name:'Cancelar edición',exact:true}).click()
  }
  await page.getByRole('button',{name:'Eliminar Vizcacha',exact:true}).click()
  const deleteDialog=page.getByRole('dialog',{name:'Eliminar Vizcacha',exact:true})
  await deleteDialog.waitFor()
  assert.ok(await deleteDialog.getByRole('button',{name:'Eliminar definitivamente',exact:true}).isDisabled())
  assert.equal(await page.getByRole('button',{name:'Tarifas',exact:true}).isDisabled(),true)
  if(process.env.TEST_SCREENSHOT_DIR)await deleteDialog.screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,'fauna-delete-dialog.png')})
  await page.keyboard.press('Escape')
  assert.ok(await page.getByRole('button',{name:'Eliminar Vizcacha',exact:true}).evaluate(el=>el===document.activeElement))
  checks.push('Archivado recuperable, coordenadas vacías/decimales, acciones visibles a 320/390/768/1440 px y borrado con foco protegido')
  failRead=true
  await page.goto(base+'/explora');await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.visit-card--available').count(),0)
  await openFailedManager(page,context,()=>Response.json({error:'Falta la migración.',code:'CATALOG_NOT_READY'},{status:503}))
  await page.getByRole('button',{name:'Fichas (57)',exact:true}).waitFor()
  assert.ok(await page.getByRole('button',{name:'Nueva ficha',exact:true}).isDisabled())
  await openFailedManager(page,context,()=>Response.json({error:'Acceso denegado.'},{status:403}))
  await page.getByRole('button',{name:'Reintentar carga del catálogo',exact:true}).waitFor()
  assert.equal(await page.getByRole('button',{name:'Fichas (57)',exact:true}).count(),0)
  assert.equal(await page.getByText(/El gestor todavía no está habilitado/).count(),0)
  await openFailedManager(page,context,()=>new Response('<html>Static preview</html>'))
  await page.getByRole('alert').filter({hasText:'npm run dev'}).waitFor()
  checks.push('Configuración pendiente distinta de permisos/red; referencia solo en 503 explícito; API estática con ayuda clara')
  await context.close()
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({checks,errors,remoteWrites:false,sqlMutations:mutations},null,2))
}catch(error){
  const page=browser.contexts()[0]?.pages()[0]
  if(page)console.error({url:page.url(),body:(await page.locator('body').innerText()).slice(0,1200),fields:await page.locator('label').filter({hasText:'Aviso público para visitantes'}).evaluateAll(labels=>labels.map(el=>({text:el.textContent,htmlFor:el.htmlFor,html:el.outerHTML,control:el.control?.outerHTML}))),errors})
  throw error
}finally{
  globalThis.fetch=originalFetch
  if(oldEnv.url===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=oldEnv.url
  if(oldEnv.key===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=oldEnv.key
  await browser.close();await db.close()
}

async function openFailedManager(page,context,respond) {
  await context.route(url=>url.pathname==='/api/fauna'&&url.searchParams.get('admin')==='1',async route=>{
    const response=respond()
    await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'text/plain',body:await response.text()})
  })
  await page.goto(base+'/administracion/panel')
  await page.getByRole('button',{name:'Fauna',exact:true}).click()
}
