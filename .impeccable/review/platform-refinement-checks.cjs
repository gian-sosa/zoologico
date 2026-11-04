const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/typography-review/node_modules/playwright')

const origin = 'http://127.0.0.1:5173'
const routes = { home: '/', entradas: '/entradas', explorar: '/explorar', animal: '/fauna/vizcacha', comunidad: '/blog', mesa: '/mesadepartes', claims: '/libro-de-reclamaciones', login: '/administracion', missing: '/404' }
const review = '.impeccable/review/'

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  const protectedRegions = []
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      for (const [name, route] of Object.entries(routes)) {
        await page.goto(origin + route, { waitUntil: 'networkidle' })
        await page.locator('main h1').waitFor()
        await page.evaluate(() => document.fonts.ready)
        const metrics = await page.evaluate(() => {
          const main = document.querySelector('main')
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            heading: getComputedStyle(main.querySelector('h1')).fontFamily,
            titleSize: getComputedStyle(main.querySelector('h1')).fontSize,
            titleWeight: getComputedStyle(main.querySelector('h1')).fontWeight,
            body: getComputedStyle(main).fontFamily,
            fontReady: document.fonts.check('400 17px Figtree'),
            inputSizes: [...main.querySelectorAll('input:not([type="checkbox"]),select,textarea')].map(input => getComputedStyle(input).fontSize),
            brokenImages: [...document.images].filter(image => image.complete && !image.naturalWidth).map(image => image.src),
          }
        })
        assert.equal(metrics.overflow, false, `${name}/${width}: document overflow`)
        assert.deepEqual(metrics.brokenImages, [], `${name}/${width}: broken image`)
        assert.ok(name === 'home' ? !metrics.heading.includes('Figtree') : metrics.heading.includes('Figtree'), `${name}/${width}: font scope`)
        assert.ok(metrics.inputSizes.every(size => parseFloat(size) >= 16), `${name}/${width}: undersized input`)
        results.push({ name, width, ...metrics })
        if ([390, 1440].includes(width)) {
          await page.screenshot({ path: `${review}platform-after-${name}-${width}.png`, fullPage: name !== 'explorar' })
          if (name === 'explorar') {
            await page.locator('#fauna').evaluate(element => element.scrollIntoView({ block: 'start' }))
            await page.screenshot({ path: `${review}platform-after-directory-${width}.png` })
          }
          if (name === 'home') {
            await page.evaluate(() => scrollTo(0, 0))
            const welcome = await page.locator('.home-welcome').boundingBox()
            const crop = { left: 0, top: 0, width, height: Math.ceil(welcome.y + welcome.height) }
            const beforeHero = await sharp(`${review}platform-before-home-${width}.png`).extract(crop).raw().toBuffer()
            const afterHero = await sharp(`${review}platform-after-home-${width}.png`).extract(crop).raw().toBuffer()
            assert.ok(beforeHero.equals(afterHero), `home hero changed at ${width}`)
            const nav = await page.locator('.site-navbar').screenshot()
            const footer = await page.locator('footer').screenshot()
            assert.ok(nav.equals(fs.readFileSync(`${review}platform-protected-nav-${width}.png`)), `navbar changed at ${width}`)
            assert.ok(footer.equals(fs.readFileSync(`${review}platform-protected-footer-${width}.png`)), `footer changed at ${width}`)
            protectedRegions.push({ width, homeHeroPixelIdentical: true, navbarPixelIdentical: true, footerPixelIdentical: true })
          }
        }
      }
      assert.deepEqual(errors, [], `${width}: runtime errors`)
      await page.close()
    }

    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(origin + '/explorar', { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: 'Buscar una especie', exact: true }).click()
    await page.getByRole('searchbox').fill('vizcacha')
    await page.locator('.map-directory > li').first().waitFor()
    assert.equal(await page.locator('.map-directory > li').count(), 1)
    assert.equal(await page.locator('.map-directory .visit-status').isVisible(), true)
    await page.getByRole('button', { name: 'Ubicar Vizcacha en el mapa', exact: true }).click()
    assert.equal(await page.getByRole('searchbox').inputValue(), '')
    await page.getByRole('button', { name: 'Ampliar pantalla', exact: true }).click()
    assert.equal(await page.locator('dialog[open]').count(), 1)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 0)

    await page.goto(origin + '/mesadepartes', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Enviar documento', exact: true }).click()
    assert.ok(await page.locator('[role="alert"]').count())
    await page.locator('a[href="#mp-name"]').click()
    assert.equal(await page.locator('#mp-name').evaluate(element => document.activeElement === element), true)
    assert.equal(await page.locator('#mp-name').getAttribute('aria-invalid'), 'true')
    await page.locator('#mp-name').fill('María de los Ángeles Álvarez Huamán')
    await page.keyboard.press('Tab')
    assert.equal(await page.locator('#mp-institution').evaluate(element => getComputedStyle(element).outlineWidth), '3px')
    await page.screenshot({ path: `${review}platform-form-error-390.png`, fullPage: true })

    await page.goto(origin + '/fauna/vizcacha', { waitUntil: 'networkidle' })
    await page.locator('.animal-fact').first().click()
    assert.equal(await page.locator('.animal-fact').first().getAttribute('aria-expanded'), 'true')
    await page.getByRole('button', { name: 'Roedores', exact: true }).click()
    assert.equal(await page.getByRole('button', { name: 'Siguiente', exact: true }).isVisible(), true)

    await page.setViewportSize({ width: 640, height: 800 })
    await page.goto(origin + '/libro-de-reclamaciones', { waitUntil: 'networkidle' })
    await page.getByRole('checkbox', { name: 'El consumidor es menor de edad.' }).check()
    assert.equal(await page.locator('#claim-guardian_name').isVisible(), true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.close()

    const noFonts = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await noFonts.route('**/fonts/**', route => route.abort())
    await noFonts.goto(origin + '/mesadepartes', { waitUntil: 'networkidle' })
    assert.equal(await noFonts.locator('h1').isVisible(), true)
    assert.equal(await noFonts.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await noFonts.close()

    // Browser-only fixture: renders the existing administrative UI without server writes.
    const admin = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    await admin.route('**/src/features/auth/auth.context.tsx', route => route.fulfill({ contentType: 'application/javascript', body: `export const useAuth=()=>({role:'administrador',username:'revision-visual',loading:false,configured:false,logout:async()=>{},user:null});export const AuthProvider=({children})=>children;export const consumePostLoginNext=()=>null;` }))
    await admin.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
    await admin.goto(origin + '/administracion/panel', { waitUntil: 'networkidle' })
    await admin.getByRole('heading', { name: 'Panel de gestión' }).waitFor()
    for (const width of [1440, 390]) {
      await admin.setViewportSize({ width, height: 1000 })
      for (const tab of ['Resumen', 'Tarifas', 'Solicitudes', 'Reclamaciones', 'Blog', 'Fauna', 'Cuenta']) {
        await admin.getByRole('button', { name: tab, exact: true }).click()
        assert.equal(await admin.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `admin ${tab}/${width}: overflow`)
        if (['Resumen', 'Tarifas'].includes(tab)) await admin.screenshot({ path: `${review}platform-admin-${tab}-${width}.png`, fullPage: true })
      }
    }
    await admin.close()
  } finally {
    await browser.close()
  }
  fs.writeFileSync(`${review}platform-refinement-results.json`, JSON.stringify({ results, protectedRegions, interactions: 'passed', blockedFontFallback: 'passed' }, null, 2))
  console.log(JSON.stringify({ combinations: results.length, protectedRegions, interactions: 'passed', blockedFontFallback: 'passed' }, null, 2))
}

run().catch(error => { console.error(error); process.exitCode = 1 })
