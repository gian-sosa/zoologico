// Navegador real, Supabase simulado: no modifica datos ni archivos remotos.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const base = `http://127.0.0.1:${server.httpServer.address().port}`
const screenshots = process.env.TEST_SCREENSHOT_DIR
if (screenshots) await mkdir(screenshots, { recursive: true })
const errors = []
let browser
const stub = `
export const isSupabaseConfigured = true;
export const ADMIN_EMAIL_DOMAIN = 'unsch.edu.pe';
export const isAdminEmail = email => email?.endsWith('@unsch.edu.pe') ?? false;
const user = { id: 'fixture-admin', email: 'fixture@unsch.edu.pe', is_anonymous: false };
export const getSupabase = () => ({
 auth: {
  getSession: async () => ({ data: { session: window.__team.admin ? { user, access_token: 'fixture' } : null }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  signOut: async () => ({ error: null }),
 },
 from(table) {
  let action = 'read', payload, id, start = 0, end = 99;
  const query = {
   select() { return this; }, order() { return this; },
   eq(key, value) { id = value; return this; },
   range(a,b) { start=a; end=b; return this; },
   upsert(value) { action='save'; payload=value; return this; },
   update(value) { action='save'; payload=value; return this; },
   delete() { action='delete'; return this; },
   maybeSingle: async () => ({ data: window.__team.admin ? { user_id: user.id } : null, error: null }),
   async single() {
    const state=window.__team;
    if(state.saveError) return { data:null, error:{code:'42501'} };
    const row={...payload,id:payload.id??id};
    state.records=state.records.filter(item=>item.id!==row.id).concat(row);
    state.saves++;
    return {data:row,error:null};
   },
   then(resolve,reject) {
    const state=window.__team;
    if(table!=='nosotros') return Promise.resolve({data:[],count:0,error:null}).then(resolve,reject);
    if(action==='delete') {
     if(state.deleteError) return Promise.resolve({data:null,error:{code:'42501'}}).then(resolve,reject);
     state.records=state.records.filter(item=>item.id!==id);
     return Promise.resolve({data:[{id}],error:null}).then(resolve,reject);
    }
    return Promise.resolve({data:state.records.slice(start,end+1),error:state.readError?{code:'500'}:null}).then(resolve,reject);
   },
  };
  return query;
 },
 storage: { from: () => ({
  getPublicUrl: () => ({data:{publicUrl:'/logo-zoo.webp'}}),
  upload: async (path, blob) => {
   window.__team.uploads.push({path,size:blob.size,type:blob.type});
   return {data:{path},error:null};
  },
  remove: async paths => { window.__team.removed.push(...paths); return {data:[],error:null}; },
 }) },
});
`

async function fixture(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  await context.addInitScript(options => {
    window.__team = { admin: true, records: [{ id: 'original', nombre: 'Perfil de demostración', ocupacion: 'Cuidador · Datos de prueba', biografia: 'Perfil ficticio para comprobar la presentación del equipo. Estos datos solo existen en la prueba del navegador.', foto_path: 'original.webp' }], saves: 0, uploads: [], removed: [], ...options }
  }, options)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== base) return route.abort()
     if (url.pathname === '/src/shared/supabase.ts') return route.fulfill({ contentType: 'application/javascript', body: stub })
     if (url.pathname === '/api/staff-access') return route.fulfill({ json: { role: 'administrador_general' } })
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, json: { error: 'Fixture', code: 'CATALOG_NOT_READY' } })
    return route.continue()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => dialog.accept())
  return { page, context }
}

async function capture(page, label) {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'))
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('main img')].map(image => image.decode().catch(() => {})))
      window.scrollTo(0, 0)
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), `${label}: overflow ${width}`)
    if (screenshots) await page.screenshot({ path: join(screenshots, `${label}-${width}.png`), fullPage: true })
  }
}

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) })
  const { page, context } = await fixture()
  await page.goto(`${base}/administracion/panel`)
  await page.getByRole('button', { name: /^Nosotros(?: \d+)?$/ }).click()
  await page.getByRole('button', { name: 'Agregar trabajador' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Trabajadora de prueba')
  await page.getByLabel('Ocupación', { exact: true }).fill('Veterinaria')
  await page.getByLabel('Breve biografía').fill('Biografía de demostración para verificar el guardado y su publicación.')
  await page.getByLabel('Fotografía', { exact: true }).setInputFiles({ name: 'falso.png', mimeType: 'image/png', buffer: Buffer.from('no es una imagen') })
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await page.getByRole('alert').filter({ hasText: 'no es una imagen' }).waitFor()
  assert.equal(await page.evaluate(() => window.__team.uploads.length), 0)
  await page.getByLabel('Fotografía', { exact: true }).setInputFiles('public/logo-zoo.webp')
  await page.evaluate(() => { window.__team.saveError = true })
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await page.getByRole('alert').filter({ hasText: 'No se pudo confirmar' }).waitFor()
  assert.equal(await page.getByLabel('Nombre', { exact: true }).inputValue(), 'Trabajadora de prueba')
  await capture(page, 'nosotros-admin-error')
  await page.evaluate(() => { window.__team.saveError = false })
  await page.getByRole('button', { name: 'Guardar perfil' }).evaluate(button => { button.click(); button.click() })
  await page.getByRole('status').filter({ hasText: 'Perfil guardado' }).waitFor()
  assert.equal(await page.evaluate(() => window.__team.saves), 1)
  assert.equal(await page.evaluate(() => window.__team.uploads.length), 1, 'No repite la foto al reintentar')
  assert.equal(await page.getByRole('button', { name: 'Agregar trabajador' }).evaluate(button => button === document.activeElement), true, 'Guardar devuelve el foco al alta')
  await page.getByRole('button', { name: 'Agregar trabajador' }).press('Enter')
  await page.getByRole('button', { name: 'Cancelar', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.textContent === 'Agregar trabajador')
  await page.getByRole('button', { name: 'Editar a Trabajadora de prueba', exact: true }).click()
  await page.getByLabel('Ocupación', { exact: true }).fill('Veterinaria del zoológico')
  await page.getByLabel('Fotografía', { exact: true }).setInputFiles('public/logo-zoo.webp')
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await page.getByRole('status').filter({ hasText: 'Perfil guardado' }).waitFor()
  assert.equal(await page.evaluate(() => window.__team.removed.length), 1)
  await capture(page, 'nosotros-admin')
  await page.getByRole('link', { name: 'Nosotros', exact: true }).first().click()
  await page.getByRole('heading', { name: 'Trabajadora de prueba', exact: true }).waitFor()
  assert.equal(await page.getByText('Veterinaria del zoológico', { exact: true }).count(), 1)
  assert.equal(await page.locator('main input[type=file]').count(), 0)
  await capture(page, 'nosotros-public')
  await page.getByRole('link', { name: 'Acceso del personal' }).click()
  await page.getByRole('button', { name: /^Nosotros(?: \d+)?$/ }).click()
  await page.evaluate(() => { window.__team.deleteError = true })
  await page.getByRole('button', { name: 'Eliminar a Trabajadora de prueba', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'No se pudo eliminar' }).waitFor()
  assert.equal(await page.evaluate(() => window.__team.removed.length), 1, 'No borra la foto tras fallar la eliminación')
  await page.evaluate(() => { window.__team.deleteError = false })
  await page.getByRole('button', { name: 'Eliminar a Trabajadora de prueba', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'Perfil eliminado' }).waitFor()
  assert.equal(await page.evaluate(() => window.__team.records.length), 1)
  await context.close()

  const publicView = await fixture({ admin: false, records: [], readError: true })
  await publicView.page.goto(`${base}/nosotros`)
  await publicView.page.getByRole('alert').waitFor()
  assert.equal(await publicView.page.locator('.team-empty').count(), 0)
  await publicView.page.evaluate(() => { window.__team.readError = false })
  await publicView.page.getByRole('button', { name: 'Volver a intentar' }).click()
  await publicView.page.getByRole('heading', { name: 'Nuestro equipo, muy pronto.' }).waitFor()
  await capture(publicView.page, 'nosotros-empty')
  await publicView.page.goto(`${base}/blog`)
  await publicView.page.waitForURL('**/404')
  await publicView.context.close()
  assert.deepEqual(errors, [])
  console.log('PASS: alta, validación de imagen, reintento sin duplicados, edición, reemplazo de foto, publicación, eliminación, permisos de UI, error/vacío y móvil/escritorio.')
} finally {
  await browser?.close()
  await server.close()
}
