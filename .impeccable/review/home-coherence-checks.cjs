const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/totorilla-style-review/node_modules/playwright')

const out = '.impeccable/review'
const base = 'http://127.0.0.1:5173'
const round = process.argv[2] || 'first'
const results = { viewports: [], interactions: [], states: [], errors: [] }
const stable = page => page.evaluate(async () => {
  await document.fonts.ready
  for (const image of document.images) image.loading = 'eager'
  await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
  scrollTo(0, 0)
})
const noOverflow = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const [width, height] of [[320, 900], [390, 844], [639, 1000], [768, 1024], [1024, 900], [1280, 900], [1440, 1000], [1600, 1000], [844, 390]]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
      await context.route('**/rest/v1/tariff_overrides*', route => route.fulfill({ json: [] }))
      const page = await context.newPage()
      page.on('pageerror', error => results.errors.push(error.message))
      await page.goto(base, { waitUntil: 'networkidle' })
      await stable(page)
      const metrics = await page.evaluate(() => {
        const root = document.querySelector('.home-page')
        const box = selector => {
          const { x, y, width, height } = root.querySelector(selector).getBoundingClientRect()
          return { x, y, width, height }
        }
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          missingImages: [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')),
          h1Count: root.querySelectorAll('h1').length,
          prices: [...root.querySelectorAll('.home-price-list dd')].map(p => p.textContent),
          font: getComputedStyle(root.querySelector('h1')).fontFamily,
          clippedButtons: [...root.querySelectorAll('.home-button')].filter(a => a.scrollWidth > a.clientWidth + 1).map(a => a.textContent),
          buttons: [...root.querySelectorAll('.home-button')].map(a => ({ text: a.textContent, height: a.getBoundingClientRect().height })),
          hero: box('.home-welcome'),
          tariffs: box('#tarifas'),
          location: box('#como-llegar'),
        }
      })
      assert.equal(metrics.overflow, false, `overflow ${width}`)
      assert.deepEqual(metrics.missingImages, [])
      assert.equal(metrics.h1Count, 1)
      assert.deepEqual(metrics.clippedButtons, [])
      assert.deepEqual(metrics.prices, ['S/ 6.00', 'S/ 4.00', 'S/ 2.00', 'S/ 4.00', 'S/ 3.00', 'S/ 2.00'])
      assert.ok(metrics.buttons.every(button => button.height >= 52))
      assert.ok(metrics.tariffs.y > metrics.hero.y + metrics.hero.height)
      const suffix = height === 390 ? `${width}-landscape` : width
      await page.screenshot({ path: `${out}/home-coherence-${round}-${suffix}.png`, fullPage: true })
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: `${out}/home-coherence-${round}-${width}-viewport.png` })
        for (const [selector, target] of [['.home-intro-actions a[href="#tarifas"]', 'tarifas'], ['.home-essentials a', 'como-llegar'], ['a[href="#antes-de-venir"]', 'antes-de-venir'], ['.home-close a', 'visita']]) {
          await page.locator(selector).click()
          assert.equal(new URL(page.url()).hash, `#${target}`)
          assert.ok(await page.locator(`#${target}`).evaluate(el => el.getBoundingClientRect().top >= 100))
        }
        for (const selector of ['.home-button--sun', '.home-button--ink', '.home-button--outline', '.home-button--on-ink']) {
          const button = page.locator(selector).first()
          await button.scrollIntoViewIfNeeded()
          await page.mouse.move(0, 0)
          const normal = await button.evaluate(el => getComputedStyle(el).backgroundColor)
          await button.hover()
          const hover = await button.evaluate(el => getComputedStyle(el).backgroundColor)
          assert.notEqual(normal, hover)
          await page.keyboard.press('Tab')
          await button.focus()
          assert.equal(await button.evaluate(el => el.matches(':focus-visible')), true)
          assert.equal(await button.evaluate(el => getComputedStyle(el).outlineWidth), '3px')
        }
        for (const summary of await page.locator('summary').all()) {
          await summary.focus()
          await page.keyboard.press('Enter')
          assert.equal(await summary.evaluate(el => el.parentElement.open), true)
        }
        await noOverflow(page)
        await page.evaluate(() => scrollTo(0, 0))
        await page.screenshot({ path: `${out}/home-coherence-${round}-${width}-details.png`, fullPage: true })
        const google = page.getByRole('link', { name: /^Cómo llegar en Google Maps/ })
        assert.equal(await google.getAttribute('target'), '_blank')
        assert.match(await google.getAttribute('rel'), /noopener/)
        assert.match(await google.getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/search/)
        if (width === 390) {
          await page.getByRole('button', { name: 'Abrir menú' }).click()
          await page.screenshot({ path: `${out}/home-coherence-${round}-${width}-menu.png` })
          await page.keyboard.press('Escape')
          assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
        }
        await page.locator('.home-school-visit a').click()
        assert.equal(new URL(page.url()).pathname, '/mesadepartes')
        await page.goto(base, { waitUntil: 'networkidle' })
        await page.getByRole('link', { name: 'Ver mapa del zoo', exact: true }).click()
        assert.equal(new URL(page.url()).pathname, '/explorar')
        await page.goto(base, { waitUntil: 'networkidle' })
        await page.getByRole('link', { name: 'Descubre nuestra fauna', exact: true }).click()
        assert.equal(new URL(page.url()).pathname, '/explorar')
        assert.equal(new URL(page.url()).hash, '#fauna')
        results.interactions.push({ width, anchors: 4, hoverAndFocus: 4, disclosures: 3, routes: ['mesadepartes', 'explorar', 'explorar#fauna'], googleLink: true })
      }
      results.viewports.push({ width, height, ...metrics })
      await context.close()
    }
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      let fail = true
      let release
      const held = new Promise(resolve => { release = resolve })
      await context.route('**/rest/v1/tariff_overrides*', async route => {
        await held
        await route.fulfill(fail ? { status: 503, json: { message: 'Fixture unavailable' } } : { json: [] })
      })
      const page = await context.newPage()
      page.on('pageerror', error => results.errors.push(error.message))
      await page.goto(base, { waitUntil: 'domcontentloaded' })
      await page.getByText('Consultando tarifas vigentes…', { exact: true }).waitFor()
      await page.locator('#tarifas').screenshot({ path: `${out}/home-coherence-${round}-${width}-loading.png` })
      release()
      const retry = page.getByRole('button', { name: 'Reintentar consulta de tarifas', exact: true })
      await retry.waitFor()
      await noOverflow(page)
      await page.locator('#tarifas').screenshot({ path: `${out}/home-coherence-${round}-${width}-fallback.png` })
      fail = false
      await retry.click()
      await retry.waitFor({ state: 'detached' })
      results.states.push({ width, loading: true, fallback: true, retry: true })
      await context.close()
    }
    assert.deepEqual(results.errors, [])
    fs.writeFileSync(`${out}/home-coherence-${round}-results.json`, JSON.stringify(results, null, 2))
    console.log(JSON.stringify({ viewports: results.viewports.map(v => `${v.width}x${v.height}`), interactions: results.interactions, states: results.states, errors: results.errors }, null, 2))
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
