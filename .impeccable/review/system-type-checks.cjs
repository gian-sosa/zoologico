const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require('C:/Users/gian/AppData/Local/Temp/opencode/typography-review/node_modules/playwright')

const routes = { home: '/', entradas: '/entradas', explorar: '/explorar', animal: '/fauna/vizcacha', comunidad: '/blog', mesa: '/mesadepartes', claims: '/libro-de-reclamaciones', login: '/administracion', missing: '/404' }
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      for (const [name, route] of Object.entries(routes)) {
        await page.goto('http://127.0.0.1:5173' + route, { waitUntil: 'networkidle' })
        await page.locator('main h1').waitFor()
        await page.evaluate(async () => {
          await document.fonts.ready
          for (const image of document.images) image.loading = 'eager'
          await Promise.all([...document.images].map(image => image.decode().catch(() => {})))
          scrollTo(0, 0)
        })
        const metrics = await page.evaluate(() => {
          const main = document.querySelector('main')
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            bodyFont: getComputedStyle(main).fontFamily,
            headingFont: getComputedStyle(main.querySelector('h1')).fontFamily,
            background: getComputedStyle(document.querySelector('.home-page, .internal-routes')).backgroundColor,
            underlined: [...document.querySelectorAll('a, button')].filter(element => element.getBoundingClientRect().width && getComputedStyle(element).textDecorationLine.includes('underline')).map(element => element.textContent.trim()),
            brokenImages: [...document.images].filter(image => !image.naturalWidth).map(image => image.src),
          }
        })
        assert.equal(metrics.overflow, false, `${name}/${width}: overflow`)
        assert.equal(metrics.bodyFont, metrics.headingFont, `${name}/${width}: font mismatch`)
        assert.ok(metrics.bodyFont.includes('system-ui'), `${name}/${width}: system font missing`)
        assert.equal(metrics.background, 'rgb(255, 255, 255)', `${name}/${width}: not white`)
        assert.deepEqual(metrics.brokenImages, [], `${name}/${width}: broken images`)
        if ([390, 1440].includes(width) && ['home', 'entradas', 'mesa', 'claims'].includes(name)) {
          await page.screenshot({ path: `.impeccable/review/system-type-${name}-${width}.png`, fullPage: true })
        }
        results.push({ name, width, ...metrics })
      }
      assert.deepEqual(errors, [])
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
      const link = page.locator('.home-intro-copy .home-text-link')
      await link.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      assert.equal(await link.evaluate(element => getComputedStyle(element).outlineWidth), '3px')
      await link.hover()
      assert.equal(await link.evaluate(element => getComputedStyle(element).textDecorationLine), 'none')
      if (width === 390) {
        await page.getByRole('button', { name: 'Abrir menú' }).click()
        const active = page.locator('.site-navbar__mobile-link[aria-current="page"]')
        assert.equal(await active.evaluate(element => getComputedStyle(element).textDecorationLine), 'none')
        assert.notEqual(await active.evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)')
        await page.screenshot({ path: '.impeccable/review/system-type-mobile-menu.png' })
        await page.keyboard.press('Escape')
        assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
      }
      await page.close()
    }
  } finally { await browser.close() }
  fs.writeFileSync('.impeccable/review/system-type-results.json', JSON.stringify(results, null, 2))
  console.log(JSON.stringify({ combinations: results.length, underlined: results.filter(result => result.underlined.length) }, null, 2))
}
run().catch(error => { console.error(error); process.exitCode = 1 })
