const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/home-review/node_modules/playwright')

function contrast(a, b) {
  const luminance = value => value.match(/[\d.]+/g).slice(0, 3).map(Number).map(c => {
    const n = c / 255
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
  }).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0)
  const [light, dark] = [luminance(a), luminance(b)].sort((a, b) => b - a)
  return (light + .05) / (dark + .05)
}

async function run() {
  const before = process.argv.includes('--before')
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  try {
    for (const width of before ? [1440, 390] : [320, 390, 768, 1024, 1440, 1600]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
      await page.evaluate(async () => {
        await document.fonts.ready
        for (const image of document.images) image.loading = 'eager'
        await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
      })
      await page.screenshot({ path: `.impeccable/review/palette-${before ? 'before-' : ''}${width}.png`, fullPage: true })
      if (before) { await page.close(); continue }
      if (width === 1440) {
        const cdp = await page.context().newCDPSession(page)
        for (const type of ['deuteranopia', 'protanopia', 'tritanopia']) {
          await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
          await page.screenshot({ path: `.impeccable/review/palette-${type}.png`, fullPage: true })
        }
        await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
        await cdp.detach()
      }
      const metrics = await page.evaluate(() => {
        const style = selector => {
          const element = document.querySelector(selector)
          const css = getComputedStyle(element)
          return { color: css.color, background: css.backgroundColor, font: css.fontFamily }
        }
        const pairs = [
          ['.home-page', '.home-page'],
          ['.home-section-heading > p', '.home-visit'],
          ['.home-tariffs', '.home-tariffs'],
          ['.home-price-list dt', '.home-tariffs'],
          ['.home-tariffs > h3', '.home-tariffs'],
          ['.home-price-list > div', '.home-tariffs', 'borderBottomColor'],
          ['.home-button--sun', '.home-button--sun'],
          ['.site-navbar__link', '.site-navbar'],
          ['.site-navbar__visit', '.site-navbar__visit'],
          ['.site-footer__muted', '.site-footer'],
          ['.site-footer__cta', '.site-footer__cta'],
        ].map(([foreground, background, property = 'color']) => ({
          foreground, background,
          color: getComputedStyle(document.querySelector(foreground))[property],
          surface: getComputedStyle(document.querySelector(background)).backgroundColor,
          minimum: property === 'color' ? 4.5 : 3,
        }))
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          nav: style('.site-navbar'), footer: style('footer'), tariff: style('.home-tariffs'),
          pairs,
          brokenImages: [...document.images].filter(i => !i.naturalWidth).map(i => i.src),
          priceCount: document.querySelectorAll('.home-price-list dd').length,
        }
      })
      assert.equal(metrics.overflow, false, `overflow at ${width}`)
      assert.equal(metrics.nav.background, metrics.footer.background)
      assert.equal(metrics.nav.background, metrics.tariff.background)
      assert.equal(metrics.priceCount, 6)
      assert.deepEqual(metrics.brokenImages, [])
      for (const pair of metrics.pairs) {
        pair.contrast = Number(contrast(pair.color, pair.surface).toFixed(2))
        assert.ok(pair.contrast >= pair.minimum, `${pair.foreground}: ${pair.contrast}`)
      }
      if (width === 390 || width === 1440) {
        await page.getByRole('link', { name: 'Consulta las tarifas' }).click()
        assert.equal(new URL(page.url()).hash, '#tarifas')
        assert.ok(await page.locator('#tarifas').evaluate(e => e.getBoundingClientRect().top >= 100))
        await page.locator('summary').first().focus()
        await page.keyboard.press('Enter')
        assert.equal(await page.locator('details').first().getAttribute('open'), '')
        await page.locator('.site-footer__cta').focus()
        assert.equal(await page.locator('.site-footer__cta').evaluate(e => e.matches(':focus-visible')), true)
        await page.screenshot({ path: `.impeccable/review/palette-${width}-footer-focus.png` })
        await page.locator('.site-footer__cta').hover()
        const hover = await page.locator('.site-footer__cta').evaluate(e => ({ color: getComputedStyle(e).color, bg: getComputedStyle(e).backgroundColor }))
        assert.ok(contrast(hover.color, hover.bg) >= 4.5)
        if (width === 390) {
          await page.evaluate(() => scrollTo(0, 0))
          await page.getByRole('button', { name: 'Abrir menú' }).click()
          await page.screenshot({ path: '.impeccable/review/palette-mobile-menu.png' })
          await page.keyboard.press('Escape')
          assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
        }
        await page.goto('http://127.0.0.1:5173/entradas', { waitUntil: 'networkidle' })
        assert.equal(await page.locator('.site-navbar').evaluate(e => getComputedStyle(e).backgroundColor), metrics.nav.background)
        assert.equal(await page.locator('footer').evaluate(e => getComputedStyle(e).backgroundColor), metrics.footer.background)
        await page.screenshot({ path: `.impeccable/review/palette-${width}-entradas.png`, fullPage: true })
      }
      assert.deepEqual(errors, [])
      results.push({ width, ...metrics, errors })
      await page.close()
    }
    if (!before) fs.writeFileSync('.impeccable/review/palette-results.json', JSON.stringify(results, null, 2))
    console.log(before ? 'Baseline captured at 1440 and 390px' : JSON.stringify(results, null, 2))
  } finally { await browser.close() }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
