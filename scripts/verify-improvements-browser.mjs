// React real y servicios simulados: nunca envía documentos, fotos ni tarifas a producción.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { saveBrowserFailure } from './browser-evidence.mjs'

const server = process.env.TEST_BASE_URL ? null : await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server?.listen()
const base = process.env.TEST_BASE_URL ?? `http://127.0.0.1:${server.httpServer.address().port}`
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'Usa un servidor local de desarrollo.')
let browser
const failures = []
const checks = []
const browserLog = []
const screenshots = process.env.TEST_SCREENSHOT_DIR
if (screenshots) await mkdir(screenshots, { recursive: true })

const stub = `
export const isSupabaseConfigured = true;
export const ADMIN_EMAIL_DOMAIN = 'unsch.edu.pe';
export const isAdminEmail = email => email?.endsWith('@unsch.edu.pe') ?? false;
const user = { id: 'fixture-user', email: 'fixture@unsch.edu.pe', is_anonymous: false, user_metadata: { full_name: 'Persona de prueba' } };
const session = () => window.__fixture.admin ? { user, access_token: 'fixture-token' } : null;
const client = {
  auth: {
    getSession: async () => ({ data: { session: session() }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }),
    signInWithOAuth: async () => { throw new Error('Red de prueba no disponible'); },
  },
  from(table) {
    let start = 0, end = 99;
    const query = {
      select() { return this; }, eq() { return this; }, neq() { return this; }, order() { return this; },
      range(from, to) { start = from; end = to; return this; },
      maybeSingle: async () => ({ data: window.__fixture.admin ? { user_id: user.id } : null, error: null }),
      then(resolve, reject) {
        const f = window.__fixture;
        let data = [], count = 0, error = null;
        if (table === 'tariff_overrides') { data = [{ id: 'adulto', price: 8 }]; if (f.tariffError) error = new Error('Sin conexión'); }
        if (table === 'nosotros') {
          if (f.teamError) error = new Error('No se pudo cargar el equipo.');
          count = 3;
          data = Array.from({ length: count }, (_, i) => ({ id: String(i), nombre: 'Trabajador de prueba ' + (i + 1), ocupacion: 'Cuidador', biografia: 'Biografía de prueba del trabajador del zoológico.', foto_path: i + '.webp' })).slice(start, end + 1);
        }
        if (table === 'discount_requests') {
          count = 1;
          data = [{ id: 'documento-de-prueba', name: 'Visitante de prueba', email: 'correo@ejemplo.test', subject: 'Solicitud de prueba', document_type: 'Solicitud', message: 'Contenido de prueba para verificar la bandeja.', createdAt: '2026-11-08T02:30:00Z' }];
        }
        return Promise.resolve({ data, count, error }).then(resolve, reject);
      },
    };
    return query;
  },
  storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '/home/entrada.webp' } }) }) },
};
export const getSupabase = () => client;
`

async function fixture({ admin = false, tariffError = false, teamError = false, reducedMotion = 'reduce' } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion, serviceWorkers: 'block' })
  if (screenshots) await context.tracing.start({ screenshots: true, snapshots: true })
  await context.addInitScript(value => { window.__fixture = value }, { admin, tariffError, teamError })
  const state = { tariffFailure: false, claimsFailure: true, staffFailure: false, invitations: [], writes: [] }
  await context.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin !== new URL(base).origin) return route.abort()
    if (url.pathname === '/src/shared/supabase.ts') return route.fulfill({ contentType: 'text/javascript', body: stub })
    if (url.pathname === '/api/staff-access') return route.fulfill({ status: admin ? 200 : 403, json: admin ? { role: 'administrador_general' } : { error: 'Sin acceso' } })
    if (url.pathname === '/api/staff') {
      assert.equal(route.request().headers().authorization, 'Bearer fixture-token')
      const method = route.request().method()
      if (method !== 'GET' && state.staffFailure) return route.fulfill({ status: 500, json: { error: 'Fallo de personal de prueba' } })
      if (method === 'POST') state.invitations.push({ ...route.request().postDataJSON(), expires_at: '2027-01-01' })
      if (method === 'DELETE') state.invitations = state.invitations.filter(item => item.email !== url.searchParams.get('email'))
      return route.fulfill({ json: method === 'GET' ? { role: 'administrador_general', members: [], invitations: state.invitations } : { ok: true } })
    }
    if (url.pathname === '/api/tariffs') {
      state.writes.push(route.request().postDataJSON())
      return route.fulfill({ status: state.tariffFailure ? 500 : 200, json: state.tariffFailure ? { error: 'Fallo de prueba' } : { ok: true } })
    }
    if (url.pathname === '/api/claims') return route.fulfill({ status: state.claimsFailure ? 503 : 200, json: state.claimsFailure ? { error: 'Fallo de prueba' } : {
      ready: true, provider: { name: 'Proveedor de prueba', ruc: '00000000000', address: 'Dirección de prueba', privacyContact: 'privacidad@ejemplo.test', privacyNotice: 'Aviso de prueba.' },
    } })
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, json: { error: 'Catálogo de prueba', code: 'CATALOG_NOT_READY' } })
    return route.continue()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => failures.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') {
      browserLog.push(message.text())
      if (browserLog.length > 100) browserLog.shift()
    }
  })
  return { context, page, state }
}

async function verifyViewport(page, label) {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    // El cambio de viewport y las fuentes deben estar aplicados antes de medir en CI.
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    if (screenshots) await page.screenshot({ path: join(screenshots, `${label}-${width}.png`) })
    const layout = await page.evaluate(() => ({
      viewport: innerWidth,
      width: document.documentElement.scrollWidth,
      overflowing: [...document.querySelectorAll('main *')].filter(el => {
        const rect = el.getBoundingClientRect()
        return rect.width > 0 && rect.right > innerWidth + 1
      }).slice(0, 10).map(el => ({ tag: el.tagName, id: el.id, class: el.className, right: el.getBoundingClientRect().right })),
    }))
    // Tolerancia de 2px: las métricas tipográficas del headless de Linux pueden
    // exceder el ancho por subpíxeles sin romper el diseño en otros entornos.
    assert.ok(layout.width <= layout.viewport + 2, `${label}: desbordamiento a ${width}px; ${JSON.stringify(layout)}`)
  }
}

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) })

  const admin = await fixture({ admin: true, tariffError: true })
  await admin.page.goto(`${base}/administracion/panel`)
  await admin.page.getByRole('button', { name: /^Tarifas(?: \d+)?$/ }).click()
  const tariffs = admin.page.getByRole('region', { name: 'Gestión de tarifas', exact: true })
  // Identificar acciones por su función, no por textos que cambian con el diseño.
  const save = tariffs.getByRole('button').and(tariffs.getByTestId('tariff-save'))
  const retry = tariffs.getByRole('button').and(tariffs.getByTestId('tariff-retry'))
  await tariffs.getByRole('alert').filter({ hasText: 'No se pudieron cargar las tarifas vigentes' }).waitFor()
  await retry.waitFor()
  assert.equal(await save.isDisabled(), true)
  assert.equal(await admin.page.locator('#price-adulto').inputValue(), '')
  await verifyViewport(admin.page, 'tarifas-error')
  await admin.page.evaluate(() => { window.__fixture.tariffError = false })
  await retry.click()
  await admin.page.waitForFunction(() => !document.querySelector('#price-adulto').disabled)
  await admin.page.locator('#price-adulto').fill('9.25')
  await admin.page.getByRole('button', { name: 'Resumen', exact: true }).click()
  await admin.page.getByRole('button', { name: /^Tarifas(?: \d+)?$/ }).click()
  assert.equal(await admin.page.locator('#price-adulto').inputValue(), '9.25')
  await admin.page.locator('#price-ninos').fill('')
  await save.click()
  assert.equal(await admin.page.locator('#price-ninos').evaluate(el => el === document.activeElement), true)
  assert.equal(admin.state.writes.length, 0)
  await admin.page.locator('#price-ninos').fill('0')
  admin.state.tariffFailure = true
  await save.click()
  await admin.page.getByRole('alert').filter({ hasText: 'No se pudo confirmar' }).waitFor()
  assert.equal(await admin.page.locator('#price-adulto').inputValue(), '9.25')
  admin.state.tariffFailure = false
  await save.evaluate(el => { el.click(); el.click() })
  await admin.page.getByRole('status').filter({ hasText: 'Tarifas actualizadas' }).waitFor()
  assert.equal(admin.state.writes.length, 2, 'Un intento fallido y un lote confirmado, sin doble envío')
  assert.equal(admin.state.writes[1].action, 'save-many')
  assert.equal(admin.state.writes[1].tariffs.length, 6)
  await verifyViewport(admin.page, 'tarifas')
  await admin.page.getByRole('button', { name: /^Solicitudes(?: \d+)?$/ }).click()
  await admin.page.getByText(/7 de noviembre de 2026/).waitFor()
  checks.push('Tarifas: carga fallida bloqueada, reintento, borrador entre secciones, cero explícito, lote único, doble clic y error con datos conservados; fechas de documentos en Lima')
  await admin.page.getByRole('button', { name: 'Personal', exact: true }).click()
  const email = admin.page.getByLabel('Correo institucional')
  await email.fill('nuevo@unsch.edu.pe')
  admin.state.staffFailure = true
  await admin.page.getByRole('button', { name: 'Agregar', exact: true }).click()
  await admin.page.getByRole('alert').filter({ hasText: 'Fallo de personal' }).waitFor()
  assert.equal(await email.inputValue(), 'nuevo@unsch.edu.pe')
  admin.state.staffFailure = false
  await admin.page.getByRole('button', { name: 'Agregar', exact: true }).click()
  await admin.page.getByText('nuevo@unsch.edu.pe', { exact: true }).waitFor()
  assert.equal(await email.inputValue(), '')
  await admin.page.getByRole('button', { name: 'Revocar acceso', exact: true }).click()
  await admin.page.getByRole('button', { name: 'Confirmar revocación', exact: true }).click()
  await admin.page.getByText('Todavía no hay cuentas de niveles inferiores registradas.').waitFor()
  assert.equal(admin.state.invitations.length, 0)
  checks.push('Personal: sesión en API, invitación, error recuperable sin perder correo y revocación confirmada')
  await admin.context.close()

  const gallery = await fixture({ teamError: true })
  await gallery.page.goto(`${base}/nosotros`)
  await gallery.page.getByRole('button', { name: 'Volver a intentar' }).waitFor()
  assert.equal(await gallery.page.locator('.team-empty').count(), 0)
  await verifyViewport(gallery.page, 'nosotros-error')
  await gallery.page.evaluate(() => { window.__fixture.teamError = false })
  await gallery.page.getByRole('button', { name: 'Volver a intentar' }).click()
  await gallery.page.getByText('Trabajador de prueba 3', { exact: true }).waitFor()
  assert.equal(await gallery.page.locator('.team-profile').count(), 3)
  assert.equal(await gallery.page.locator('input[type="file"]').count(), 0)
  await verifyViewport(gallery.page, 'nosotros')
  checks.push('Nosotros: error distinto de vacío, recuperación y perfiles públicos adaptados a todos los tamaños')
  await gallery.context.close()

  const voices = await fixture({ reducedMotion: 'no-preference' })
  await voices.page.goto(`${base}/`)
  await voices.page.getByRole('heading', { name: 'Hay paseos que se vuelven recuerdos.' }).waitFor()
  await voices.page.waitForFunction(() => document.querySelector('.site-navbar').classList.contains('site-navbar--over-hero'))
  assert.equal(await voices.page.getByRole('main').getByRole('link', { name: 'Planifica tu visita' }).count(), 0)
  assert.equal(await voices.page.getByRole('link', { name: 'Consulta las tarifas', exact: true }).getAttribute('href'), '#tarifas')
  assert.equal(await voices.page.getByRole('link', { name: 'Ver mapa del zoo', exact: true }).getAttribute('href'), '/explorar')
  const history = voices.page.locator('.home-history')
  assert.equal(await history.locator('details').count(), 0)
  assert.equal(await history.getByRole('heading', { name: 'Nuestra misión', exact: true }).isVisible(), true)
  assert.equal(await history.getByRole('heading', { name: 'Nuestra visión', exact: true }).isVisible(), true)
  assert.equal(await history.locator('.home-values dt').count(), 3)
  assert.equal(await history.locator('.home-milestones li').count(), 4)
  assert.equal(await voices.page.locator('.home-care-rules li').count(), 6)
  assert.equal(await voices.page.getByText('Descuento especial para instituciones educativas públicas.', { exact: true }).isVisible(), true)
  await voices.page.getByRole('link', { name: 'Consulta las tarifas', exact: true }).click()
  await voices.page.waitForFunction(() => {
    const top = document.querySelector('#tarifas').getBoundingClientRect().top
    return top >= 80 && top < innerHeight
  })
  assert.equal(await voices.page.locator('.home-rate-list > div').count(), 6)
  await voices.page.waitForFunction(() => !document.querySelector('.site-navbar').classList.contains('site-navbar--over-hero'))
  checks.push('Navegación: transparencia de portada y fondo sólido al desplazarse mediante IntersectionObserver')
  assert.equal(await voices.page.getByRole('heading', { name: 'Parqueo vehicular', exact: true }).isVisible(), true)
  checks.push('Home: ingreso y parqueo visibles desde la portada; seis normas, descuento educativo e historia, misión, visión, tres valores y cuatro hitos abiertos sin desplegables')
  assert.equal(await voices.page.locator('.home-voices-toggle').count(), 0)
  await voices.page.mouse.move(8, 8)
  await voices.page.locator('.home-voices').scrollIntoViewIfNeeded()
  const voiceOffset = () => voices.page.evaluate(() => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41
  })
  await voices.page.waitForFunction(() => {
    const track = document.querySelector('.home-voices-track-set')
    return Math.abs(new DOMMatrixReadOnly(getComputedStyle(track).transform).m41) > 1
  })
  const trackClip = await voices.page.locator('.home-voices-clip').boundingBox()
  const clipCenterY = trackClip.y + Math.min(trackClip.height, 200) / 2
  await voices.page.mouse.move(trackClip.x + trackClip.width / 2, clipCenterY)
  await voices.page.waitForTimeout(250)
  const hoveredOffset = await voiceOffset()
  await voices.page.waitForTimeout(500)
  assert.ok(Math.abs((await voiceOffset()) - hoveredOffset) < 1, 'El carrusel debe pausarse al pasar el puntero')
  await voices.page.mouse.move(8, 8)
  const releasedOffset = await voiceOffset()
  await voices.page.waitForFunction(start => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 > start + 1
  }, releasedOffset)

  await voices.page.mouse.move(trackClip.x + trackClip.width / 2, clipCenterY)
  const dragStart = await voiceOffset()
  await voices.page.mouse.down()
  await voices.page.mouse.move(trackClip.x + trackClip.width / 2 - 220, clipCenterY, { steps: 10 })
  await voices.page.mouse.up()
  const dragEnd = await voiceOffset()
  assert.ok(Math.abs(dragEnd - dragStart) > 150, 'El arrastre debe mover el carrusel')
  await voices.page.mouse.move(8, 8)
  await voices.page.waitForTimeout(250)
  const afterDragOffset = await voiceOffset()
  await voices.page.waitForFunction(start => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 > start + 1
  }, afterDragOffset)

  await voices.page.keyboard.press('Tab')
  const voicesRegion = voices.page.getByRole('region', { name: 'Comentarios de visitantes', exact: true })
  await voicesRegion.focus()
  await voices.page.waitForTimeout(250)
  const focusOffset = await voiceOffset()
  await voices.page.waitForTimeout(500)
  assert.ok(Math.abs((await voiceOffset()) - focusOffset) < 1, 'El carrusel debe pausarse con foco de teclado')
  await voices.page.keyboard.press('ArrowRight')
  await voices.page.waitForFunction(start => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 > start + 100
  }, focusOffset)
  const afterArrowOffset = await voiceOffset()
  await voices.page.keyboard.press('ArrowLeft')
  await voices.page.waitForFunction(start => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 < start - 100
  }, afterArrowOffset)
  await verifyViewport(voices.page, 'home')
  checks.push('Home: testimonios en carrusel con avance automático, arrastre, flechas, pausa al interactuar y sin desbordamiento')
  await voices.context.close()

  const reduced = await fixture()
  await reduced.page.goto(`${base}/`)
  await reduced.page.getByRole('heading', { name: 'Hay paseos que se vuelven recuerdos.' }).waitFor()
  await reduced.page.locator('.home-voices').scrollIntoViewIfNeeded()
  const reducedOffset = () => reduced.page.evaluate(() => {
    const track = document.querySelector('.home-voices-track-set')
    return -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41
  })
  const stillOffset = await reducedOffset()
  await reduced.page.waitForTimeout(600)
  assert.ok(Math.abs((await reducedOffset()) - stillOffset) < 1, 'Con movimiento reducido no debe avanzar solo')
  const reducedVoices = reduced.page.getByRole('region', { name: 'Comentarios de visitantes', exact: true })
  await reducedVoices.focus()
  await reduced.page.keyboard.press('ArrowRight')
  await reduced.page.waitForFunction(() => {
    const track = document.querySelector('.home-voices-track-set')
    return Math.abs(new DOMMatrixReadOnly(getComputedStyle(track).transform).m41) > 100
  })
  checks.push('Home: testimonios con movimiento reducido quedan estáticos y se recorren con flechas')
  await reduced.context.close()

  const video = await fixture()
  await video.page.goto(`${base}/`)
  await video.page.locator('.home-video').waitFor()
  assert.equal(await video.page.locator('.home-video-frame iframe').count(), 0)
  const videoButton = video.page.getByRole('button', { name: /Reproducir video/ })
  await videoButton.scrollIntoViewIfNeeded()
  await video.page.waitForFunction(() => {
    const image = document.querySelector('.home-video-play img')
    return image?.getAttribute('src') === '/home/entrada.webp' && image.naturalWidth > 0
  })
  await videoButton.click()
  await video.page.waitForFunction(() => {
    const frame = document.querySelector('.home-video-frame iframe')
    return frame?.getAttribute('src')?.includes('youtube-nocookie.com/embed/BmPK_IGapPQ') ?? false
  })
  checks.push('Home: video con respaldo local si falla su miniatura y reproductor cargado solo al pulsar reproducir')
  await video.context.close()

  const practical = await fixture({ tariffError: true })
  await practical.page.goto(`${base}/#tarifas`)
  await practical.page.getByRole('button', { name: 'Reintentar consulta de tarifas' }).waitFor()
  await verifyViewport(practical.page, 'home-tarifas-error')
  await practical.page.evaluate(() => { window.__fixture.tariffError = false })
  await practical.page.getByRole('button', { name: 'Reintentar consulta de tarifas' }).click()
  await practical.page.locator('.home-visit-payment [role="status"]').waitFor({ state: 'detached' })
  assert.equal(await practical.page.locator('.home-rate-list').nth(1).locator('div').count(), 3)
  assert.equal(await practical.page.locator('.home-care-rules li').count(), 6)
  const definitionGroups = await practical.page.locator('dl > div').evaluateAll(groups =>
    groups.map(group => [...group.children].map(child => child.tagName)))
  assert.ok(definitionGroups.length >= 3)
  for (const group of definitionGroups) {
    assert.ok(group.every(tag => tag === 'DT' || tag === 'DD'), `Grupo descriptivo inválido: ${group}`)
    assert.ok(group.includes('DD') && group.lastIndexOf('DT') < group.indexOf('DD') && group[0] === 'DT')
  }
  checks.push('Accesibilidad: listas descriptivas de Home y pie con grupos DT/DD válidos, sin bloques decorativos como hermanos')
  const homeTariffColors = await practical.page.evaluate(() => ({
    board: getComputedStyle(document.querySelector('.home-visit-board')).backgroundImage,
    price: getComputedStyle(document.querySelector('.home-rate-list dd')).color,
    school: getComputedStyle(document.querySelector('.home-school-invitation')).backgroundColor,
  }))
  const homeContrast = await practical.page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d')
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    }
    const luminance = ([r, g, b]) => [r, g, b].map(value => {
      const channel = value / 255
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
    }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
    return [
      '.home-essentials dt', '.home-encounter-photo figcaption p',
      '.home-encounter-photo figcaption span', '.home-content-button',
      '.home-arrival-info p', '.home-arrival-info strong', '.home-care-rule-text',
      '.home-purpose-statements > section:first-child h3',
      '.home-purpose-statements > section:first-child p',
      '.home-purpose-statements > section:last-child p', '.home-values dd',
      '.home-milestone-year', '.home-voices-heading h2', '.home-voices-heading h2 span',
      '.home-voice blockquote p',
    ].map(selector => {
      const element = document.querySelector(selector)
      const foreground = luminance(rgba(getComputedStyle(element).color))
      let parent = element, background
      while (parent) {
        const color = rgba(getComputedStyle(parent).backgroundColor)
        if (color[3] === 255) { background = luminance(color); break }
        parent = parent.parentElement
      }
      background ??= 1
      return { selector, ratio: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) }
    })
  })
  for (const sample of homeContrast) assert.ok(sample.ratio >= 4.5, `Home: contraste insuficiente ${JSON.stringify(sample)}`)
  checks.push('Home: verde profundo y amarillo coherentes en secciones, botones y testimonios; contraste textual comprobado')
  await practical.page.getByRole('link', { name: 'Entradas', exact: true }).first().click()
  await practical.page.waitForURL('**/entradas')
  await practical.page.locator('.tickets-rules').waitFor()
  assert.equal(await practical.page.locator('.tickets-rules li').count(), 6)
  assert.equal(await practical.page.locator('.tickets-price-list').nth(1).locator('div').count(), 3)
  const ticketsTariffColors = await practical.page.evaluate(() => ({
    board: getComputedStyle(document.querySelector('.tickets-board')).backgroundImage,
    price: getComputedStyle(document.querySelector('.tickets-price-list dd')).color,
    school: getComputedStyle(document.querySelector('.tickets-school')).backgroundColor,
  }))
  assert.deepEqual(ticketsTariffColors, homeTariffColors)
  assert.equal(await practical.page.locator('.tickets-intro h1').evaluate(el => getComputedStyle(el).animationName), 'none')
  await verifyViewport(practical.page, 'entradas')
  checks.push('Home: error y reintento conservan ingreso y parqueo; normas y precios completos tanto en Home como en Entradas')
  checks.push('Entradas: tarifario con el mismo verde y amarillo de Home, sin desbordamiento y con movimiento reducido')
  await practical.context.close()

  const ticketsMotion = await fixture({ reducedMotion: 'no-preference' })
  await ticketsMotion.page.addInitScript(() => {
    window.__ticketReveals = []
    const animate = HTMLElement.prototype.animate
    HTMLElement.prototype.animate = function (...args) {
      if (this.closest('.tickets-page')) window.__ticketReveals.push({
        location: this.matches('.tickets-visit-location'),
        rule: this.matches('.tickets-rules li'),
      })
      return animate.apply(this, args)
    }
  })
  await ticketsMotion.page.goto(`${base}/entradas`)
  await ticketsMotion.page.locator('.tickets-intro h1').waitFor()
  assert.equal(await ticketsMotion.page.locator('.tickets-intro h1').evaluate(el => getComputedStyle(el).animationName), 'tickets-title-enter')
  await ticketsMotion.page.locator('.tickets-visit-location').scrollIntoViewIfNeeded()
  await ticketsMotion.page.waitForFunction(() => window.__ticketReveals.some(item => item.location))
  await ticketsMotion.page.locator('.tickets-rules li').last().scrollIntoViewIfNeeded()
  await ticketsMotion.page.waitForFunction(() => window.__ticketReveals.some(item => item.rule))
  await ticketsMotion.page.emulateMedia({ reducedMotion: 'reduce' })
  await ticketsMotion.page.waitForFunction(() => document.querySelector('.tickets-page').getAnimations({ subtree: true }).length === 0)
  await ticketsMotion.page.getByRole('link', { name: 'Ver mapa del zoo' }).focus()
  assert.equal(await ticketsMotion.page.getByRole('link', { name: 'Ver mapa del zoo' }).evaluate(el => getComputedStyle(el).outlineStyle), 'solid')
  checks.push('Entradas: título y secciones animados al entrar; se cancelan al activar movimiento reducido y conservan foco de teclado')
  await ticketsMotion.context.close()

  const visitor = await fixture()
  await visitor.page.goto(`${base}/libro-de-reclamaciones`)
  await visitor.page.getByRole('button', { name: 'Reintentar consulta del libro' }).waitFor()
  await visitor.page.locator('#claim-name').fill('Visitante de prueba')
  assert.equal(await visitor.page.getByText(/Este libro virtual aún no está habilitado/).count(), 0)
  visitor.state.claimsFailure = false
  await visitor.page.getByRole('button', { name: 'Reintentar consulta del libro' }).click()
  await visitor.page.getByText('Proveedor de prueba · RUC 00000000000', { exact: true }).waitFor()
  assert.equal(await visitor.page.locator('#claim-name').inputValue(), 'Visitante de prueba')
  assert.equal(await visitor.page.getByRole('button', { name: 'Registrar reclamación' }).isEnabled(), true)
  await verifyViewport(visitor.page, 'reclamaciones')
  await visitor.page.goto(`${base}/administracion`)
  await visitor.page.getByRole('button', { name: 'Continuar con Google' }).click()
  await visitor.page.getByRole('alert').filter({ hasText: 'Comprueba tu conexión' }).waitFor()
  assert.equal(await visitor.page.getByRole('button', { name: 'Continuar con Google' }).isEnabled(), true)
  checks.push('Reclamaciones: reintenta la disponibilidad sin perder el formulario; login: fallo OAuth recuperable y sin promesas rechazadas')

  await visitor.page.goto(`${base}/explorar`)
  await visitor.page.getByLabel('Buscar por nombre o número').fill('alpaca')
  await visitor.page.getByRole('button', { name: 'Aumentar zoom' }).click()
  // El croquis está integrado en Explorar; ya no hay un enlace «Ver mapa».
  const croquis = visitor.page.getByRole('region', { name: 'Croquis interactivo del zoológico', exact: true })
  await croquis.scrollIntoViewIfNeeded()
  await croquis.waitFor({ state: 'visible' })
  assert.equal(await visitor.page.getByLabel('Buscar por nombre o número').inputValue(), 'alpaca')
  assert.match(await visitor.page.locator('#croquis output').innerText(), /150/)
  await visitor.page.goto(`${base}/mesadepartes`)
  await visitor.page.getByRole('heading', { name: 'Mesa de Partes', exact: true }).waitFor()
  await visitor.page.keyboard.press('Tab')
  assert.equal(await visitor.page.evaluate(() => document.activeElement.textContent), 'Saltar al contenido')
  await visitor.page.keyboard.press('Enter')
  assert.equal(await visitor.page.evaluate(() => document.activeElement.id), 'contenido-principal')
  await visitor.page.getByLabel('Nombres y apellidos', { exact: true }).fill('Visitante de prueba')
  await visitor.page.getByRole('button', { name: 'Enviar documento', exact: true }).click()
  await visitor.page.locator('a[href="#mp-email"]').click()
  assert.equal(await visitor.page.getByLabel('Nombres y apellidos', { exact: true }).inputValue(), 'Visitante de prueba')
  checks.push('Navegación: los enlaces internos conservan búsqueda y zoom; salto al contenido con teclado y formularios con foco en errores')
  await visitor.context.close()
  assert.deepEqual(failures, [])
  console.log(JSON.stringify({ checks, pageErrors: failures, widths: [320, 390, 768, 1440], remoteWrites: false }, null, 2))
} catch (error) {
  await saveBrowserFailure(browser, screenshots, error, { checks, pageErrors: failures, consoleErrors: browserLog })
  throw error
} finally {
  await browser?.close()
  await server?.close()
}
