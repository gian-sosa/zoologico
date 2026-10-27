const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844], ['tablet', 768, 1024], ['narrow', 320, 800], ['desktop-1280', 1280, 900], ['desktop-1600', 1600, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.setDefaultNavigationTimeout(15000)
    console.log(`Checking ${name}: ${width}px`)
    await page.route('http://localhost:8400/**', (route) => route.abort())
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
    await page.evaluate(async () => {
      await document.fonts.ready
      for (const image of document.images) image.loading = 'eager'
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    })
    const measurements = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      heading: document.querySelector('h1').getBoundingClientRect().toJSON(),
      fonts: document.fonts.check('600 32px "Barlow Semi Condensed"') && document.fonts.check('16px Barlow'),
      brokenImages: [...document.querySelectorAll('main img')].filter((image) => !image.naturalWidth).map((image) => image.src),
      mainH1: document.querySelectorAll('main h1').length,
      prices: [...document.querySelectorAll('#tarifas dd')].map((item) => item.textContent),
    }))
    assert.equal(measurements.overflow, false, `overflow at ${width}`)
    assert.equal(measurements.fonts, true)
    assert.equal(measurements.mainH1, 1)
    assert.equal(measurements.brokenImages.length, 0)
    assert.equal(measurements.prices.length, 3)
    await page.screenshot({ path: `.impeccable/review/${name}.png`, fullPage: true })
    if (name === 'desktop' || name === 'mobile') {
      await page.screenshot({ path: `.impeccable/review/${name}-viewport.png` })
      await page.getByRole('link', { name: 'Consulta las tarifas' }).click()
      assert.equal(new URL(page.url()).hash, '#tarifas')
      const tariffTop = await page.locator('#tarifas').evaluate((element) => element.getBoundingClientRect().top)
      assert.ok(tariffTop >= 100 && tariffTop < height, 'tariff anchor clears fixed nav')
      await page.getByRole('link', { name: 'Parqueo y recomendaciones' }).click()
      assert.equal(new URL(page.url()).hash, '#antes-de-venir')
      const summary = page.locator('summary').first()
      await summary.focus()
      await page.keyboard.press('Enter')
      assert.equal(await summary.evaluate((element) => element.parentElement.open), true)
      await page.locator('summary').nth(1).click()
      await page.locator('summary').nth(2).click()
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: `.impeccable/review/${name}-details.png`, fullPage: true })
      await summary.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      const focus = await summary.evaluate((element) => ({ visible: element.matches(':focus-visible'), width: getComputedStyle(element).outlineWidth }))
      assert.equal(focus.visible, true)
      assert.equal(focus.width, '3px')
      await page.screenshot({ path: `.impeccable/review/${name}-focus.png` })
      await page.keyboard.press('Enter')
      assert.equal(await summary.evaluate((element) => element.parentElement.open), false)
      const mapLink = page.getByRole('link', { name: /Cómo llegar en Google Maps/ })
      assert.equal(await mapLink.getAttribute('target'), '_blank')
      assert.ok((await mapLink.getAttribute('href')).includes('api=1&query='))
      if (name === 'mobile') {
        await page.getByRole('button', { name: 'Abrir menú' }).click()
        assert.equal(await page.getByRole('button', { name: 'Cerrar menú' }).getAttribute('aria-expanded'), 'true')
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.screenshot({ path: '.impeccable/review/mobile-menu.png' })
        await page.keyboard.press('Escape')
        assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
      }
      await page.locator('.home-intro-copy a[href="/explora"]').click()
      assert.equal(new URL(page.url()).pathname, '/explora')
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
      await page.locator('.home-school-visit a').click()
      assert.equal(new URL(page.url()).pathname, '/mesadepartes')
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' })
      await page.locator('.home-close a').click()
      assert.equal(new URL(page.url()).pathname, '/entradas')
    }
    assert.deepEqual(errors, [], `page errors at ${width}`)
    results.push({ name, width, height, ...measurements, pageErrors: errors })
    await context.close()
  }
  fs.writeFileSync('.impeccable/review/home-checks.json', JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 2))
  await browser.close()
}

run().catch((error) => { console.error(error); process.exit(1) })
