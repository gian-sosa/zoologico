const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/home-review/node_modules/playwright')

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  for (const [name, width, height] of [['redesign-desktop', 1440, 1000], ['redesign-mobile', 390, 844], ['redesign-tablet', 768, 1024], ['redesign-narrow', 320, 800], ['redesign-1024', 1024, 900], ['redesign-1280', 1280, 900], ['redesign-1600', 1600, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('http://localhost:8400/**', (route) => route.abort())
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
    await page.evaluate(async () => {
      await document.fonts.ready
      for (const image of document.images) image.loading = 'eager'
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    })
    const measurements = await page.evaluate(() => {
      const hero = document.querySelector('.home-welcome').getBoundingClientRect()
      const tariffs = document.querySelector('#tarifas').getBoundingClientRect()
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        brokenImages: [...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.src),
        h1Count: document.querySelectorAll('main h1').length,
        font: getComputedStyle(document.querySelector('h1')).fontFamily,
        bodyFont: getComputedStyle(document.querySelector('main')).fontFamily,
        fontLoaded: document.fonts.check('650 32px "Bricolage Grotesque"') && document.fonts.check('400 17px "Source Sans 3"'),
        visitorPrices: [...document.querySelectorAll('#tarifas .home-admission dd')].map((i) => i.textContent),
        parkingPrices: [...document.querySelectorAll('#tarifas .home-parking dd')].map((i) => i.textContent),
        tariffsBelowHero: tariffs.top >= hero.bottom,
        navbarColor: getComputedStyle(document.querySelector('header')).backgroundColor,
      }
    })
    assert.equal(measurements.overflow, false, `overflow at ${width}`)
    assert.equal(measurements.h1Count, 1)
    assert.equal(measurements.fontLoaded, true)
    assert.equal(measurements.visitorPrices.length, 3)
    assert.equal(measurements.parkingPrices.length, 3)
    assert.equal(measurements.tariffsBelowHero, true)
    assert.deepEqual(measurements.brokenImages, [])
    await page.screenshot({ path: `.impeccable/review/${name}.png`, fullPage: true })
    await page.screenshot({ path: `.impeccable/review/${name}-viewport.png` })
    if (width === 1440 || width === 390) {
      await page.getByRole('link', { name: 'Consulta las tarifas' }).click()
      assert.equal(new URL(page.url()).hash, '#tarifas')
      const anchorTop = await page.locator('#tarifas').evaluate((e) => e.getBoundingClientRect().top)
      assert.ok(anchorTop >= 100 && anchorTop < height)
      await page.screenshot({ path: `.impeccable/review/${name}-tariffs.png` })
      await page.getByRole('link', { name: 'Recomendaciones para tu visita' }).click()
      assert.equal(new URL(page.url()).hash, '#antes-de-venir')
      const summaries = page.locator('summary')
      for (let i = 0; i < await summaries.count(); i++) {
        await summaries.nth(i).focus()
        await page.keyboard.press('Enter')
        assert.equal(await summaries.nth(i).evaluate((e) => e.parentElement.open), true)
      }
      await page.evaluate(() => scrollTo(0, 0))
      await page.screenshot({ path: `.impeccable/review/${name}-details.png`, fullPage: true })
      await summaries.first().focus()
      assert.equal(await summaries.first().evaluate((e) => e.matches(':focus-visible')), true)
      await page.screenshot({ path: `.impeccable/review/${name}-focus.png` })
      const external = page.getByRole('link', { name: /Cómo llegar en Google Maps/ })
      assert.equal(await external.getAttribute('target'), '_blank')
      assert.ok((await external.getAttribute('href')).includes('api=1&query='))
      await page.evaluate(() => scrollTo(0, 0))
      if (width === 390) {
        await page.getByRole('button', { name: 'Abrir menú' }).click()
        await page.screenshot({ path: `.impeccable/review/${name}-menu.png` })
        await page.keyboard.press('Escape')
        assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
      }
      await page.locator('.home-intro-copy a[href="/explora"]').click()
      assert.equal(new URL(page.url()).pathname, '/explora')
      await page.waitForFunction(() => !document.querySelector('header').classList.contains('site-navbar--home'))
      assert.equal(await page.locator('.site-navbar').evaluate((e) => e.classList.contains('site-navbar--home')), false)
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
      await page.locator('.home-school-visit a').click()
      assert.equal(new URL(page.url()).pathname, '/mesadepartes')
    }
    assert.deepEqual(errors, [])
    results.push({ name, width, height, ...measurements, errors })
    await context.close()
  }
  fs.writeFileSync('.impeccable/review/home-redesign-results.json', JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 2))
  await browser.close()
}

run().catch((error) => { console.error(error); process.exit(1) })
