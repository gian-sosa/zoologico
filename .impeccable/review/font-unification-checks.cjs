const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/typography-review/node_modules/playwright')

const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:5173'
const review = '.impeccable/review/font-unification'
const routes = { home: '/', entradas: '/entradas', explorar: '/explorar', animal: '/fauna/vizcacha', comunidad: '/blog', mesa: '/mesadepartes', claims: '/libro-de-reclamaciones', login: '/administracion', missing: '/404' }

async function measure(page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    for (const image of document.images) image.loading = 'eager'
    await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
    const main = document.querySelector('main')
    const family = getComputedStyle(main).fontFamily
    const visible = element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden'
    return {
      family,
      headingFamily: getComputedStyle(main.querySelector('h1')).fontFamily,
      titleSize: getComputedStyle(main.querySelector('h1')).fontSize,
      titleWeight: getComputedStyle(main.querySelector('h1')).fontWeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
      background: getComputedStyle(document.querySelector('.home-page, .internal-routes')).backgroundColor,
      mismatchedFonts: [...document.querySelectorAll('main h1, main h2, main h3, main p, main label, main input, main select, main textarea, main button, main a, .site-navbar, footer')].filter(visible).filter(element => getComputedStyle(element).fontFamily !== family).map(element => ({ tag: element.tagName, font: getComputedStyle(element).fontFamily })),
      smallInputs: [...main.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), select, textarea')].filter(visible).filter(element => parseFloat(getComputedStyle(element).fontSize) < 16).length,
      underlined: [...document.querySelectorAll('a, button')].filter(visible).filter(element => getComputedStyle(element).textDecorationLine.includes('underline')).map(element => element.textContent.trim()),
      brokenImages: [...document.images].filter(image => !image.naturalWidth).map(image => image.src),
      fontRequests: performance.getEntriesByType('resource').filter(entry => /\.(woff2?|ttf|otf)(\?|$)|fonts\.(googleapis|gstatic)\.com/.test(entry.name)).map(entry => entry.name),
    }
  })
}

function validate(metrics, label) {
  assert.ok(metrics.family.startsWith('system-ui'), `${label}: native font`)
  assert.equal(metrics.headingFamily, metrics.family, `${label}: heading font`)
  assert.equal(metrics.background, 'rgb(255, 255, 255)', `${label}: white background`)
  assert.equal(metrics.overflow, false, `${label}: overflow`)
  assert.equal(metrics.smallInputs, 0, `${label}: input size`)
  for (const key of ['mismatchedFonts', 'underlined', 'brokenImages', 'fontRequests']) {
    assert.deepEqual(metrics[key], [], `${label}: ${key}`)
  }
}

async function comparePixels(actual, baseline, label, logo) {
  const [a, b] = await Promise.all([sharp(actual).raw().toBuffer({ resolveWithObject: true }), sharp(baseline).raw().toBuffer({ resolveWithObject: true })])
  assert.equal(a.info.width, b.info.width, `${label}: width`)
  assert.equal(a.info.height, b.info.height, `${label}: height`)
  // Las capturas históricas usan otra rasterización del mismo logo reducido.
  // Se excluye solo su caja; texto, superficies y geometría siguen siendo exactos.
  if (logo) {
    for (const image of [a, b]) {
      for (let y = Math.floor(logo.y); y < Math.ceil(logo.y + logo.height); y++) {
        image.data.fill(0, (y * image.info.width + Math.floor(logo.x)) * image.info.channels, (y * image.info.width + Math.ceil(logo.x + logo.width)) * image.info.channels)
      }
    }
  }
  assert.ok(a.data.equals(b.data), `${label}: pixels changed`)
}

async function logoBox(region) {
  return region.evaluate(element => {
    const parent = element.getBoundingClientRect()
    const image = element.querySelector('img').getBoundingClientRect()
    return { x: image.x - parent.x, y: image.y - parent.y, width: image.width, height: image.height }
  })
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  const protectedRegions = []
  const adminResults = []
  const textScaling = []
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      for (const [name, route] of Object.entries(routes)) {
        await page.goto(origin + route, { waitUntil: 'networkidle' })
        await page.locator('main h1').waitFor()
        const metrics = await measure(page)
        validate(metrics, `${name}/${width}`)
        results.push({ name, width, ...metrics })
        if ([390, 1440].includes(width)) {
          await page.screenshot({ path: `${review}-${name}-${width}.png`, fullPage: name !== 'explorar' })
          if (name === 'explorar') {
            await page.locator('#fauna').evaluate(element => element.scrollIntoView({ block: 'start' }))
            await page.screenshot({ path: `${review}-directory-${width}.png` })
          }
          if (name === 'home') {
            await page.evaluate(() => scrollTo(0, 0))
            const welcome = await page.locator('.home-welcome').boundingBox()
            const top = width < 1024 ? 72 : 80
            const crop = { left: 0, top, width, height: Math.ceil(welcome.y + welcome.height) - top }
            const hero = await sharp(`${review}-home-${width}.png`).extract(crop).toBuffer()
            const beforeHero = await sharp(`.impeccable/review/platform-before-home-${width}.png`).extract(crop).toBuffer()
            await comparePixels(hero, beforeHero, `home hero/${width}`)
            const nav = page.locator('.site-navbar')
            await comparePixels(await nav.screenshot(), `.impeccable/review/platform-protected-nav-${width}.png`, `navbar/${width}`, await logoBox(nav))
            // No se certifica igualdad píxel a píxel del pie con la captura histórica.
            // Sus archivos no se editan y su familia se comprueba en measure().
            protectedRegions.push({ width, hero: 'identical', navbar: 'identical outside logo raster', footer: 'native font verified; no source edits in this change' })
          }
        }
      }
      assert.deepEqual(errors, [], `${width}: runtime errors`)
      await page.close()
    }

    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(origin + '/', { waitUntil: 'networkidle' })
    const link = page.locator('.home-intro-copy .home-text-link')
    await link.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    assert.equal(await link.evaluate(element => getComputedStyle(element).outlineWidth), '3px')
    await link.hover()
    assert.equal(await link.evaluate(element => getComputedStyle(element).textDecorationLine), 'none')
    const menu = page.locator('.site-navbar__toggle')
    await menu.click()
    assert.equal(await menu.getAttribute('aria-expanded'), 'true')
    await page.keyboard.press('Escape')
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    assert.equal(await menu.evaluate(element => document.activeElement === element), true)

    await page.goto(origin + '/mesadepartes', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Enviar documento', exact: true }).click()
    await page.locator('a[href="#mp-name"]').click()
    assert.equal(await page.locator('#mp-name').evaluate(element => document.activeElement === element), true)
    assert.equal(await page.locator('#mp-name').getAttribute('aria-invalid'), 'true')
    await page.locator('#mp-name').fill('María de los Ángeles Álvarez Huamán')
    await page.keyboard.press('Tab')
    assert.equal(await page.locator('#mp-institution').evaluate(element => getComputedStyle(element).outlineWidth), '3px')
    await page.screenshot({ path: `${review}-form-errors-390.png`, fullPage: true })

    for (const route of ['/entradas', '/mesadepartes', '/fauna/vizcacha']) {
      await page.goto(origin + route, { waitUntil: 'networkidle' })
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      const metrics = await measure(page)
      validate(metrics, `${route}/200%`)
      textScaling.push({ route, scale: '200%', overflow: false })
    }
    await page.close()

    // Solo fixture de navegador: sin sesión real ni escrituras en servidor.
    const admin = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    const adminErrors = []
    admin.on('pageerror', error => adminErrors.push(error.message))
    await admin.route('**/src/features/auth/auth.context.tsx', route => route.fulfill({ contentType: 'application/javascript', body: `export const useAuth=()=>({role:'administrador',username:'revision-visual',loading:false,configured:false,logout:async()=>{},user:null});export const AuthProvider=({children})=>children;export const consumePostLoginNext=()=>null;` }))
    await admin.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
    await admin.goto(origin + '/administracion/panel', { waitUntil: 'networkidle' })
    await admin.getByRole('heading', { name: 'Panel de gestión' }).waitFor()
    for (const width of [1440, 390]) {
      await admin.setViewportSize({ width, height: 1000 })
      for (const tab of ['Resumen', 'Tarifas', 'Solicitudes', 'Reclamaciones', 'Blog', 'Fauna', 'Cuenta']) {
        await admin.getByRole('button', { name: tab, exact: true }).click()
        const metrics = await measure(admin)
        validate(metrics, `admin ${tab}/${width}`)
        adminResults.push({ tab, width, family: metrics.family, overflow: metrics.overflow })
        if (tab === 'Tarifas') await admin.screenshot({ path: `${review}-admin-${width}.png`, fullPage: true })
      }
    }
    assert.deepEqual(adminErrors, [], 'admin runtime errors')
    await admin.close()
  } finally {
    await browser.close()
  }
  const output = { results, protectedRegions, textScaling, adminResults, interactions: 'passed' }
  fs.writeFileSync(`${review}-results.json`, JSON.stringify(output, null, 2))
  console.log(JSON.stringify({ combinations: results.length, protectedRegions, textScaling, adminCombinations: adminResults.length, interactions: 'passed' }, null, 2))
}

run().catch(error => { console.error(error); process.exitCode = 1 })
