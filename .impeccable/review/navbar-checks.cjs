const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

function contrast(a, b) {
  const luminance = rgb => rgb.match(/\d+/g).slice(0, 3).map(Number).map(c => {
    const value = c / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0)
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (values[0] + 0.05) / (values[1] + 0.05)
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const results = []
  try {
    for (const width of [320, 390, 640, 768, 1024, 1280, 1440, 1600]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      const geometry = await page.evaluate(() => {
        const header = document.querySelector('.site-navbar')
        const bar = document.querySelector('.site-navbar__bar')
        const boxes = [...bar.children].filter(el => getComputedStyle(el).display !== 'none').map(el => el.getBoundingClientRect().toJSON())
        return {
          header: header.getBoundingClientRect().toJSON(),
          boxes,
          overflow: document.documentElement.scrollWidth > innerWidth,
          headingTop: document.querySelector('h1').getBoundingClientRect().top,
          font: getComputedStyle(header).fontFamily,
          background: getComputedStyle(header).backgroundColor,
          ctaBackground: getComputedStyle(document.querySelector('.site-navbar__visit')).backgroundColor,
          ctaColor: getComputedStyle(document.querySelector('.site-navbar__visit')).color,
        }
      })
      assert.equal(geometry.header.x, 0)
      assert.equal(geometry.header.y, 0)
      assert.equal(geometry.header.width, width)
      assert.equal(geometry.header.height, width < 1024 ? 72 : 80)
      assert.equal(geometry.overflow, false)
      assert.equal(geometry.background, 'rgb(13, 74, 46)')
      assert.equal(geometry.ctaBackground, 'rgb(255, 255, 255)')
      assert.equal(geometry.ctaColor, geometry.background)
      assert.ok(contrast(geometry.ctaBackground, geometry.ctaColor) >= 4.5)
      assert.ok(contrast('rgb(224, 233, 227)', geometry.background) >= 4.5)
      assert.ok(geometry.headingTop > geometry.header.bottom)
      geometry.boxes.forEach((box, i) => {
        assert.ok(box.x >= 0 && box.right <= width, `clipping at ${width}`)
        if (i) assert.ok(geometry.boxes[i - 1].right <= box.left, `overlap at ${width}`)
      })
      if (width >= 1024) assert.equal(await page.locator('header [aria-current="page"]:visible').innerText(), 'Inicio')
      assert.equal(await page.locator('header a[href="/administracion/panel"]:visible').count(), 0)
      await page.screenshot({ path: `.impeccable/review/navbar-${width}.png` })
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: `.impeccable/review/navbar-${width}-full.png`, fullPage: true })
      }
      await page.evaluate(() => window.scrollTo(0, 650))
      assert.equal(await page.locator('header').evaluate(el => el.getBoundingClientRect().top), 0)
      await page.evaluate(() => window.scrollTo(0, 0))
      if (width < 1024) {
        const toggle = page.getByRole('button', { name: 'Abrir menú' })
        await toggle.focus()
        await page.keyboard.press('Enter')
        await page.locator('#menu-movil a').first().focus()
        await page.screenshot({ path: `.impeccable/review/navbar-${width}-menu.png` })
        await page.keyboard.press('Escape')
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
        assert.equal(await toggle.evaluate(el => el === document.activeElement), true)
        assert.equal(await toggle.evaluate(el => getComputedStyle(el).outlineWidth), '3px')
        await toggle.click()
        await page.locator('#menu-movil a[href="/"]').click()
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'same-route link closes menu')
        await toggle.click()
        // Click below the expanded panel, outside the fixed header.
        await page.mouse.click(width - 5, 850)
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
        await toggle.click()
        await page.locator('#menu-movil .site-navbar__mobile-link[href="/entradas"]').click()
        await page.waitForURL('**/entradas')
        await page.locator('#menu-movil a[href="/entradas"][aria-current="page"]').waitFor({ state: 'attached' })
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
        await toggle.click()
        assert.equal(await page.locator('#menu-movil [aria-current="page"]').innerText(), 'Entradas')
        await page.setViewportSize({ width: 1280, height: 900 })
        await page.waitForFunction(() => document.querySelector('.site-navbar__toggle').getAttribute('aria-expanded') === 'false')
        await page.setViewportSize({ width, height: 900 })
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'resizing closes menu')
      } else {
        await page.locator('.site-navbar__visit--desktop').focus()
        await page.screenshot({ path: `.impeccable/review/navbar-${width}-focus.png` })
        await page.locator('.site-navbar__visit--desktop').click()
        await page.waitForURL('**/entradas')
        await page.locator('.site-navbar__links a[href="/entradas"][aria-current="page"]').waitFor()
        assert.equal(await page.locator('.site-navbar__links [aria-current="page"]').innerText(), 'Entradas')
      }
      const navHeight = width < 1024 ? 72 : 80
      assert.ok(await page.locator('main').evaluate(el => el.getBoundingClientRect().top) >= navHeight)
      // Fresh internal-route load verifies the navbar does not depend on HomePage font CSS.
      await page.goto('http://127.0.0.1:5173/blog', { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.evaluate(() => document.fonts.check('600 22px "Barlow Semi Condensed"')), true)
      await page.screenshot({ path: `.impeccable/review/navbar-${width}-internal.png` })
      assert.deepEqual(errors, [])
      results.push({ width, geometry, runtimeErrors: errors, passed: true })
      await context.close()
    }

    // Administrator chrome is exercised with a browser-only fixture, not a real account.
    for (const width of [390, 1024, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 420 : 900 }, reducedMotion: 'reduce' })
      const page = await context.newPage()
      await page.route('**/src/features/auth/auth.context.tsx*', route => route.fulfill({
        contentType: 'application/javascript',
        body: `export const AuthProvider = ({children}) => children;
          export const consumePostLoginNext = () => null;
          export const useAuth = () => ({role:'administrador',loading:false,user:null,
            logout:async()=>{window.__fixtureLogout=true}});`,
      }))
      await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      if (width === 390) {
        await page.getByRole('button', { name: 'Abrir menú' }).click()
        const panel = page.locator('#menu-movil')
        assert.ok(await panel.evaluate(el => el.scrollHeight > el.clientHeight))
        await panel.getByRole('link', { name: 'Planifica tu visita' }).scrollIntoViewIfNeeded()
        await page.screenshot({ path: '.impeccable/review/navbar-admin-landscape.png' })
        await page.getByRole('button', { name: 'Cerrar sesión' }).click()
        assert.equal(await page.getByRole('button', { name: 'Abrir menú' }).getAttribute('aria-expanded'), 'false')
      } else {
        assert.equal(await page.getByRole('link', { name: 'Panel', exact: true }).isVisible(), true)
        const boxes = await page.locator('.site-navbar__bar > *').evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))
        for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i - 1].right <= boxes[i].left, `admin overlap ${width}`)
        await page.screenshot({ path: `.impeccable/review/navbar-admin-${width}.png` })
        await page.getByRole('button', { name: 'Salir', exact: true }).click()
      }
      assert.equal(await page.evaluate(() => window.__fixtureLogout), true)
      results.push({ width, administratorFixture: true, passed: true })
      await context.close()
    }
    fs.writeFileSync('.impeccable/review/navbar-checks.json', JSON.stringify(results, null, 2))
    console.log(`Passed ${results.length} navbar viewport/role checks.`)
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
