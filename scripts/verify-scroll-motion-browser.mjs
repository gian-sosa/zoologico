// Navegador real con catálogo y fotos simulados; no realiza escrituras ni peticiones externas.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { seedCatalog } from '../src/modules/catalog/domain/catalog.seed.ts'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const base = `http://127.0.0.1:${server.httpServer.address().port}`
const screenshots = process.env.TEST_SCREENSHOT_DIR
if (screenshots) await mkdir(screenshots, { recursive: true })
let browser
const errors = []
const results = []
const stub = `
export const isSupabaseConfigured = true;
export const ADMIN_EMAIL_DOMAIN = 'unsch.edu.pe';
export const isAdminEmail = () => false;
export const getSupabase = () => ({
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
  from(table) {
    let start = 0, end = 11;
    return {
      select() { return this; }, eq() { return this; }, neq() { return this; }, order() { return this; },
      range(a, b) { start = a; end = b; return this; },
      then(resolve, reject) {
        const data = table === 'visitor_photos'
          ? Array.from({ length: 24 }, (_, i) => ({ id: String(i), author: 'Visitante ' + i, owner_id: 'otro', object_path: i + '.webp', status: 'published', deletion_requested: false })).slice(start, end + 1)
          : [];
        return Promise.resolve({ data, count: table === 'visitor_photos' ? 24 : 0, error: null }).then(resolve, reject);
      },
    };
  },
  storage: { from: () => ({ createSignedUrls: async paths => ({ data: paths.map(path => ({ path, signedUrl: '/animals/venado-thumb.webp' })), error: null }) }) },
});
`

async function fixture(width, reducedMotion = 'no-preference', fallback = false) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion, serviceWorkers: 'block' })
  await context.addInitScript(fallback => {
    window.__scrollMotion = []
    const animate = Element.prototype.animate
    const ids = new WeakMap()
    let nextId = 0
    Element.prototype.animate = function (...args) {
      if (this.matches('[data-scroll-reveal]')) {
        if (!ids.has(this)) ids.set(this, ++nextId)
        window.__scrollMotion.push({ id: ids.get(this), className: this.className, variant: this.dataset.scrollReveal, keyframes: args[0], options: args[1] })
      }
      return animate.apply(this, args)
    }
    if (fallback) delete window.IntersectionObserver
  }, fallback)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== base || route.request().method() !== 'GET') return route.abort()
    if (url.pathname === '/src/shared/supabase.ts') return route.fulfill({ contentType: 'application/javascript', body: stub })
    if (url.pathname === '/api/fauna') return route.fulfill({ json: seedCatalog })
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, json: { code: 'TEST_ONLY' } })
    return route.continue()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => errors.push(error.message))
  return { context, page }
}

async function open(page, path) {
  await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded' })
  await page.locator('main h1').waitFor()
  if (path.startsWith('/blog')) await page.locator('.community-photo').first().waitFor()
  await page.evaluate(async () => { await document.fonts.ready })
}

async function scrollPage(page) {
  await page.evaluate(async () => {
    for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight * .7) {
      window.scrollTo({ top, behavior: 'instant' })
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

async function finish(page) {
  await page.evaluate(() => {
    document.querySelectorAll('[data-scroll-reveal]').forEach(el => el.getAnimations().forEach(animation => animation.finish()))
  })
}

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) })
  for (const width of [1440, 390, 320]) {
    for (const path of ['/entradas', '/explorar', '/blog']) {
      const { context, page } = await fixture(width)
      await open(page, path)
      if (screenshots) {
        const selector = path === '/entradas' ? '.tickets-journey' : path === '/explorar' ? '.explore-fauna-heading' : '.community-photo:nth-child(7)'
        await page.locator(selector).evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 140, behavior: 'instant' }))
        await page.waitForFunction(selector => window.__scrollMotion.some(entry => entry.className === document.querySelector(selector)?.className), selector)
        await page.locator(selector).evaluate(el => el.getAnimations().forEach(animation => {
          animation.pause()
          const timing = animation.effect.getTiming()
          animation.currentTime = Number(timing.delay) + Number(timing.duration) * .25
        }))
        await page.screenshot({ path: join(screenshots, `scroll-entering-${path.slice(1)}-${width}.png`) })
        await finish(page)
        await page.screenshot({ path: join(screenshots, `scroll-visible-${path.slice(1)}-${width}.png`) })
      }
      await scrollPage(page)
      const entries = await page.evaluate(() => window.__scrollMotion)
      assert.ok(entries.length > 0, `${path} ${width}: no hay entradas al hacer scroll`)
      assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length, 'Una entrada por elemento')
      for (const entry of entries) {
        const mobile = width <= 639
        const media = entry.variant === 'media'
        const fade = entry.variant === 'fade'
        assert.equal(entry.options.duration, media ? 1500 : fade ? 1000 : 1100)
        assert.ok(entry.options.delay <= (mobile ? 300 : 420))
        assert.equal(entry.options.easing, 'cubic-bezier(0.22, 0.61, 0.36, 1)')
        assert.equal(entry.keyframes[0].opacity, 0)
        assert.equal(entry.keyframes[0].transform, `translateY(${fade ? 0 : media ? (mobile ? 20 : 28) : (mobile ? 24 : 36)}px) scale(${media ? (mobile ? .98 : .96) : 1})`)
      }
      await finish(page)
      await scrollPage(page)
      assert.equal(await page.evaluate(() => window.__scrollMotion.length), entries.length, 'Sin repeticiones al volver a desplazarse')
      assert.ok(await page.locator('main').evaluate(el => el.scrollWidth <= innerWidth + 2))
      if (path === '/explorar') {
        await page.locator('#map-search').fill('venado')
        assert.equal(await page.locator('.explore-species').count(), 1)
        await page.locator('#map-search').fill('')
        assert.equal(await page.locator('.explore-species').count(), 57)
        await page.getByRole('button', { name: 'Aumentar zoom', exact: true }).first().click()
        assert.equal(await page.locator('.explore-zoom output').first().textContent(), '150 %')
        await page.getByRole('button', { name: 'Ampliar pantalla', exact: true }).click()
        await page.locator('.explore-dialog[open]').waitFor()
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('.explore-dialog[open]').count(), 0)
      }
      if (path === '/blog') {
        await page.getByRole('button', { name: 'Actualizar fotos', exact: true }).click()
        await page.locator('.community-photo').first().waitFor()
        await scrollPage(page)
        await page.locator('#photo-author').fill('Visitante')
        assert.equal(await page.locator('#photo-author').inputValue(), 'Visitante')
      }
      results.push({ path, width, entries: entries.length })
      await context.close()
    }
  }
  for (const path of ['/entradas', '/explorar', '/blog']) {
    const { context, page } = await fixture(390, 'reduce')
    await open(page, path)
    await scrollPage(page)
    assert.equal(await page.evaluate(() => window.__scrollMotion.length), 0, `${path}: movimiento reducido`)
    assert.ok(await page.locator('[data-scroll-reveal]').evaluateAll(els => els.every(el => getComputedStyle(el).opacity === '1')))
    await context.close()
  }
  const { context, page } = await fixture(390)
  await open(page, '/entradas')
  await page.locator('.tickets-journey').evaluate(el => el.scrollIntoView())
  await page.waitForFunction(() => window.__scrollMotion.some(entry => entry.className === 'tickets-journey'))
  await page.locator('.tickets-journey a').first().focus()
  assert.equal(await page.locator('.tickets-journey').evaluate(el => el.getAnimations().length), 0, 'Foco sin esperar la animación')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await scrollPage(page)
  assert.equal(await page.locator('main').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  await context.close()
  const anchor = await fixture(390)
  await open(anchor.page, '/entradas#como-llegar')
  assert.equal(await anchor.page.locator('#como-llegar').evaluate(el => el.getAnimations().length), 0)
  await anchor.context.close()
  const fallback = await fixture(390, 'no-preference', true)
  await open(fallback.page, '/explorar')
  await scrollPage(fallback.page)
  assert.equal(await fallback.page.evaluate(() => window.__scrollMotion.length), 0)
  assert.ok(await fallback.page.locator('[data-scroll-reveal]').evaluateAll(els => els.every(el => getComputedStyle(el).opacity === '1')))
  await fallback.context.close()
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ result: 'PASS', results, reducedMotion: true, keyboard: true, anchors: true, fallback: true, externalRequests: false, writes: false }))
} finally {
  await browser?.close()
  await server.close()
}
