const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/home-review/node_modules/playwright')

const routes = { entradas: '/entradas', explora: '/explora', animal: '/fauna/vizcacha', comunidad: '/blog', mesa: '/mesadepartes', claims: '/libro-de-reclamaciones', login: '/administracion', missing: '/404' }
const base = 'http://127.0.0.1:5173'
const out = '.impeccable/review'
async function settled(page) {
  await page.locator('main h1').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    for (const image of document.images) image.loading = 'eager'
    await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
    window.scrollTo(0, 0)
  })
}
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      const runtimeErrors = []
      page.on('pageerror', error => runtimeErrors.push(error.message))
      for (const [name, route] of Object.entries(routes)) {
        await page.goto(base + route, { waitUntil: 'networkidle' })
        await settled(page)
        const metrics = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          brokenImages: [...document.images].filter(image => !image.naturalWidth).map(image => image.src),
          headingFont: getComputedStyle(document.querySelector('main h1')).fontFamily,
          bodyFont: getComputedStyle(document.querySelector('main')).fontFamily,
          headingCount: document.querySelectorAll('main h1').length,
          invalidControls: [...document.querySelectorAll('main input, main select, main textarea')].filter(e => e.getBoundingClientRect().right > innerWidth).map(e => e.id),
        }))
        assert.equal(metrics.overflow, false, `${name} overflow at ${width}`)
        assert.deepEqual(metrics.brokenImages, [], `${name} images at ${width}`)
        assert.ok(metrics.headingFont.includes('Bricolage'), `${name} heading font`)
        assert.ok(metrics.bodyFont.includes('Source Sans'), `${name} body font`)
        assert.equal(metrics.headingCount, 1)
        assert.deepEqual(metrics.invalidControls, [])
        if ([390, 1440].includes(width)) {
          await page.screenshot({ path: `${out}/internal-${name}-${width}.png`, fullPage: true })
          await page.screenshot({ path: `${out}/internal-viewport-${name}-${width}.png` })
        }
        results.push({ name, width, ...metrics })
      }
      assert.deepEqual(runtimeErrors, [])
      await page.close()
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(base + '/explora', { waitUntil: 'networkidle' })
    await settled(page)
    assert.ok(await page.locator('#croquis a.absolute').first().evaluate(element => {
      const box = element.getBoundingClientRect()
      return Math.abs(box.width - box.height) < 1
    }), 'map hotspots preserve square geometry')
    await page.getByLabel('Buscar por nombre o número').fill('zzzinexistente')
    await page.getByText('No encontramos animales con esos filtros.').waitFor()
    await page.getByRole('button', { name: 'Ver todos los animales' }).click()
    await page.getByRole('button', { name: 'Con ficha educativa' }).click()
    assert.ok(await page.locator('.map-animal').count() > 0)
    await page.getByLabel('Buscar por nombre o número').fill('vizcacha')
    assert.equal(await page.locator('.map-animal').count(), 1)
    await page.getByRole('button', { name: 'Ampliar pantalla' }).click()
    await page.locator('dialog[open]').waitFor()
    await page.locator('dialog').getByRole('button', { name: 'Aumentar zoom' }).click()
    assert.ok((await page.locator('dialog output').innerText()).includes('150'))
    await page.screenshot({ path: `${out}/internal-map-dialog.png`, fullPage: true })
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.goto(base + '/fauna/vizcacha', { waitUntil: 'networkidle' })
    await settled(page)
    const fact = page.locator('.animal-fact').first()
    await fact.click()
    assert.equal(await fact.getAttribute('aria-expanded'), 'true')
    assert.ok(await fact.locator('.animal-fact-detail').isVisible())
    await fact.click()
    assert.equal(await fact.getAttribute('aria-expanded'), 'false')
    await page.getByRole('button', { name: 'Roedores', exact: true }).click()
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
    await page.getByRole('button', { name: 'Entre las grietas de las rocas', exact: true }).click()
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
    await page.getByRole('button', { name: 'Pastos y otras plantas', exact: true }).click()
    await page.getByRole('button', { name: 'Ver resultado', exact: true }).click()
    await page.getByText('3/3', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Intentar de nuevo' }).click()
    await page.getByText('Pregunta 1 de 3', { exact: true }).waitFor()
    await page.goto(base + '/mesadepartes', { waitUntil: 'networkidle' })
    await settled(page)
    await page.getByRole('button', { name: 'Enviar documento' }).click()
    await page.getByRole('alert').waitFor()
    assert.ok(await page.locator('[aria-invalid="true"]').count() > 0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${out}/internal-mesa-errors.png`, fullPage: true })
    await page.goto(base + '/blog', { waitUntil: 'networkidle' })
    await settled(page)
    await page.getByText('Normas y privacidad', { exact: true }).click()
    assert.ok(await page.getByText('Solo fotos tomadas dentro del zoológico.').isVisible())
    // Browser-only fixture: no server writes and no real authentication.
    await page.route('**/api/claims', route => route.fulfill({ json: { ready: true, provider: { name: 'Proveedor de prueba visual', ruc: '00000000000', address: 'Dirección de prueba', privacyNotice: 'Prueba local', privacyContact: '' } } }))
    await page.goto(base + '/libro-de-reclamaciones', { waitUntil: 'networkidle' })
    await settled(page)
    await page.getByRole('button', { name: 'Registrar reclamación' }).click()
    await page.getByRole('alert').waitFor()
    await page.locator('#claim-is_minor').check()
    await page.locator('#claim-guardian_name').waitFor()
    await page.locator('#claim-response_channel').selectOption('Domicilio')
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${out}/internal-claims-errors.png`, fullPage: true })
    await page.unroute('**/api/claims')
    await page.goto(base + '/administracion/panel', { waitUntil: 'networkidle' })
    await settled(page)
    assert.equal(new URL(page.url()).pathname, '/administracion')
    await page.goto(base + '/', { waitUntil: 'networkidle' })
    await settled(page)
    assert.equal(await page.locator('.internal-routes').count(), 0)
    await page.screenshot({ path: `${out}/internal-home-preserved.png`, fullPage: true })
    await page.close()

    // Render the real dashboard component with an isolated, browser-only auth fixture.
    const admin = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    await admin.route('**/src/features/auth/auth.context.tsx', route => route.fulfill({ contentType: 'application/javascript', body: `export const useAuth=()=>({role:'administrador',username:'revision-visual',loading:false,configured:false,logout:async()=>{},user:null});export const AuthProvider=({children})=>children;export const consumePostLoginNext=()=>null;` }))
    await admin.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
    await admin.goto(base + '/administracion/panel', { waitUntil: 'networkidle' })
    await settled(admin)
    for (const width of [1440, 390]) {
      await admin.setViewportSize({ width, height: 1000 })
      for (const tab of ['Resumen', 'Tarifas', 'Solicitudes', 'Reclamaciones', 'Blog', 'Fauna', 'Cuenta']) {
        await admin.getByRole('button', { name: tab, exact: true }).click()
        assert.equal(await admin.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `admin ${tab} at ${width}`)
        if (['Resumen', 'Tarifas'].includes(tab)) await admin.screenshot({ path: `${out}/internal-admin-${tab}-${width}.png`, fullPage: true })
      }
    }
    await admin.close()
    fs.writeFileSync(`${out}/internal-results.json`, JSON.stringify({ results, interactions: 'map search, empty/filter/reset, zoom/dialog/Escape; facts; quiz completion/restart; document validation; community disclosure; claims validation/minor/response; auth redirect; mocked dashboard tabs; home scoping', realSubmissions: false }, null, 2))
    // Contact sheets show every required capture at readable thumbnail scale.
    for (const width of [390, 1440]) {
      const names = Object.keys(routes)
      const tiles = await Promise.all(names.map(async name => ({ input: await sharp(`${out}/internal-${name}-${width}.png`).resize({ width: 350 }).extend({ top: 0, bottom: 0, left: 0, right: 0, background: '#fff' }).toBuffer(), name })))
      const heights = await Promise.all(tiles.map(async tile => (await sharp(tile.input).metadata()).height))
      let top = 0
      const composites = tiles.map((tile, i) => { const result = { input: tile.input, left: (i % 4) * 350, top }; if (i % 4 === 3) top += Math.max(...heights.slice(i - 3, i + 1)); return result })
      const height = Math.max(...composites.map((tile, i) => tile.top + heights[i]))
      await sharp({ create: { width: 1400, height, channels: 3, background: '#faf8f1' } }).composite(composites).png().toFile(`${out}/internal-sheet-${width}.png`)
      const viewportTiles = await Promise.all(names.map(async (name, i) => ({ input: await sharp(`${out}/internal-viewport-${name}-${width}.png`).resize({ width: width === 390 ? 390 : 720 }).toBuffer(), left: (i % 4) * (width === 390 ? 390 : 720), top: Math.floor(i / 4) * (width === 390 ? 1000 : 500) })))
      await sharp({ create: { width: width === 390 ? 1560 : 2880, height: width === 390 ? 2000 : 1000, channels: 3, background: '#faf8f1' } }).composite(viewportTiles).png().toFile(`${out}/internal-viewports-${width}.png`)
    }
    console.log(`PASS ${results.length} route/viewport checks and interaction suite`)
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
