import axe from 'axe-core'
import { test, expect } from '../e2e/fixture.mjs'

const widths = [320, 390, 430, 768, 1024, 1280, 1440, 1920]
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']
const baseline = process.env.UX_BASELINE === '1' && !process.env.CI
const panel = '/administracion/panel'
const pages = [
  { name: 'inicio', path: '/', ready: { role: 'heading', level: 1 }, controls: [{ role: 'navigation', name: 'Navegación principal' }] },
  { name: 'explorar', path: '/explorar', ready: { role: 'region', name: 'Croquis interactivo del zoológico' }, controls: [{ role: 'button', name: 'Aumentar zoom' }, { role: 'searchbox', name: 'Buscar por nombre o número' }] },
  { name: 'ficha-alpaca', path: '/fauna/alpaca', ready: { role: 'heading', name: 'Alpaca', level: 1 } },
  { name: 'mesa-de-partes', path: '/mesadepartes', ready: { role: 'heading', name: 'Mesa de Partes', level: 1 }, controls: [{ role: 'button', name: 'Enviar documento' }] },
  { name: 'reclamaciones', path: '/libro-de-reclamaciones', ready: { role: 'heading', name: 'Libro de Reclamaciones', level: 1 }, controls: [{ role: 'button', name: 'Registrar reclamación' }] },
  { name: 'panel-acceso', path: panel, ready: { role: 'button', name: 'Continuar con Google' } },
  { name: 'panel-admin', path: panel, account: 'admin', ready: { role: 'heading', name: 'Panel de gestión' } },
  { name: 'panel-fauna', path: panel, account: 'admin', ready: { role: 'heading', name: 'Panel de gestión' }, fauna: true, controls: [{ role: 'button', name: 'Nueva ficha' }] },
]

function locator(page, { role, ...options }) {
  return page.getByRole(role, { exact: true, ...options }).first()
}

async function inspectLayout(page, state, width) {
  await page.setViewportSize({ width, height: 900 })
  // Sin esperas arbitrarias: dos frames permiten completar el cambio de breakpoint.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const geometry = await page.evaluate(() => {
    const { clientWidth, scrollWidth } = document.documentElement
    const protrusions = scrollWidth <= clientWidth + 1 ? [] : Array.from(document.body.querySelectorAll('*')).filter(element => {
      if (!(element instanceof HTMLElement) || !element.getClientRects().length) return false
      const box = element.getBoundingClientRect()
      return (box.right + window.scrollX > clientWidth + 1 || box.left + window.scrollX < -1) && box.width > 1
    }).slice(0, 16).map(element => ({ tag: element.localName, id: element.id, className: element.getAttribute('class')?.slice(0, 140) }))
    return { clientWidth, scrollWidth, protrusions }
  })
  const controls = []
  for (const control of state.controls ?? []) {
    const target = locator(page, control)
    const visible = await target.isVisible()
    if (visible) await target.scrollIntoViewIfNeeded()
    const bounds = visible ? await target.boundingBox() : null
    controls.push({ name: control.name, reachable: Boolean(bounds && bounds.width > 0 && bounds.x >= -1 && bounds.x + bounds.width <= width + 1), bounds })
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  const map = state.name === 'explorar' ? await page.locator('.explore-map-viewport').first().evaluate(node => ({
    clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, overflowX: getComputedStyle(node).overflowX,
    markers: Array.from(node.querySelectorAll('a[data-enclosure="5"],a[data-enclosure="6"],a[data-enclosure="7"],a[data-enclosure="8"]')).map(link => {
      const rect = link.getBoundingClientRect()
      return { enclosure: link.dataset.enclosure, width: rect.width, height: rect.height, x: rect.x, y: rect.y }
    }),
  })) : null
  return { width, ...geometry, controls, map }
}

async function attachJson(testInfo, filename, data) {
  await testInfo.attach(filename, { body: JSON.stringify(data, null, 2), contentType: 'application/json' })
}

for (const state of pages) {
  test(`C7 · ${state.name}: responsivo y axe WCAG hasta 2.2 AA`, async ({ page, zoo }, testInfo) => {
    await page.setViewportSize({ width: widths[0], height: 900 })
    if (state.account) await zoo.session(page, state.account)
    await page.goto(new URL(state.path, zoo.baseURL).href)
    await expect(locator(page, state.ready)).toBeVisible()
    if (state.name === 'explorar') await expect(page.getByRole('link', { name: 'Alpaca', exact: true }).first()).toBeVisible()
    if (state.name === 'reclamaciones') await expect(page.getByRole('button', { name: 'Registrar reclamación', exact: true })).toBeEnabled()
    if (state.fauna) {
      await page.getByRole('navigation', { name: 'Secciones del panel de gestión' })
        .getByRole('button', { name: /^Fauna(?: \d+)?$/ }).click()
      await expect(page.getByRole('button', { name: 'Nueva ficha', exact: true })).toBeVisible()
    }
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready
      return Array.from(document.fonts).filter(font => font.status === 'loaded').map(font => ({ family: font.family, style: font.style }))
    })
    const layouts = []
    const audits = []
    for (const width of widths) {
      layouts.push(await inspectLayout(page, state, width))
      if (![390, 1440].includes(width)) continue
      if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ content: axe.source })
      const audit = await page.evaluate(tags => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), tags)
      audits.push({ width, violations: audit.violations, incomplete: audit.incomplete, passes: audit.passes.map(rule => rule.id), inapplicable: audit.inapplicable.map(rule => rule.id) })
      await testInfo.attach(`${state.name}-${width}.png`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
      if (state.name === 'explorar' && width === 390) {
        await testInfo.attach('croquis-390.png', { body: await page.locator('.explore-map-viewport').first().screenshot({ animations: 'disabled' }), contentType: 'image/png' })
      }
    }
    await attachJson(testInfo, `${state.name}.json`, { route: state.path, widths, wcagTags: tags, axeVersion: axe.version, fonts, baseline, layouts, audits })
    const failures = layouts.flatMap(row => [
      ...(row.scrollWidth > row.clientWidth + 1 ? [`${row.width}px: scroll horizontal ${row.scrollWidth}px`] : []),
      ...(row.map && row.width <= 430 && !(row.map.overflowX === 'auto' && row.map.scrollWidth > row.map.clientWidth) ? [`${row.width}px: falta el desplazamiento interno del croquis`] : []),
      ...row.controls.filter(control => !control.reachable).map(control => `${row.width}px: control fuera del área visible: ${control.name}`),
    ])
    failures.push(...audits.flatMap(({ width, violations }) =>
      violations.map(rule => `${width}px: ${rule.id} (${rule.impact}): ${rule.nodes.map(node => node.target.join(' > ')).join(', ')}`)))
    if (failures.length) console.log(`${state.name}\n${failures.join('\n')}`)
    if (!baseline) expect(failures, 'Ver adjunto JSON con selectores, impacto y asuntos de revisión manual').toEqual([])
  })
}

async function reportBehavior(testInfo, name, checks) {
  await attachJson(testInfo, name, { baseline, checks })
  if (!baseline) expect(checks.filter(check => !check.passed)).toEqual([])
}

test('C7 · teclado, salto a contenido, foco visible y movimiento reducido', async ({ page, zoo }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(zoo.baseURL)
  await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible()
  const checks = []
  // La posición del enlace depende del tamaño de fuente; medir con las fuentes listas.
  await page.evaluate(async () => { await document.fonts.ready })
  await page.keyboard.press('Tab')
  const skip = page.locator('a[href="#contenido-principal"]').first()
  const skipReady = await skip.evaluateAll(nodes => nodes[0] === document.activeElement && nodes.length > 0)
  checks.push({ label: 'El enlace de salto recibe el primer tabulador', passed: skipReady })
  if (skipReady) {
    // El foco y la geometría visible pueden actualizarse en frames distintos.
    // No se relaja el requisito: el enlace completo debe quedar dentro del viewport.
    const inspectSkip = () => skip.evaluate(link => {
      const bounds = link.getBoundingClientRect()
      const css = getComputedStyle(link)
      return {
        visible: bounds.width > 0 && bounds.height > 0 && bounds.top >= 0 && bounds.left >= 0 && bounds.bottom <= innerHeight && bounds.right <= innerWidth && css.visibility === 'visible' && Number(css.opacity) > 0,
        focusVisible: link.matches(':focus-visible'),
        focused: document.activeElement === link,
        bounds: { top: bounds.top, left: bounds.left, bottom: bounds.bottom, right: bounds.right, width: bounds.width, height: bounds.height },
        viewport: { width: innerWidth, height: innerHeight },
        transform: css.transform,
        transitionProperty: css.transitionProperty,
        transitionDuration: css.transitionDuration,
      }
    })
    if (!baseline) {
      await expect.poll(inspectSkip, {
        timeout: 1000,
        message: 'El primer Tab debe revelar completamente el enlace de salto y conservar el foco visible',
      }).toMatchObject({ visible: true, focusVisible: true, focused: true })
    }
    const result = await inspectSkip()
    checks.push({ label: 'El enlace de salto se muestra al enfocarse', passed: result.visible && result.focusVisible && result.focused, result })
    await testInfo.attach('salto-en-foco.png', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })
    await page.keyboard.press('Enter')
    checks.push({ label: 'Enter transfiere el foco al contenido', passed: await page.evaluate(() => document.activeElement?.id === 'contenido-principal') })
  }

  // Reinicia la navegación por teclado sin reanclar la recarga al destino del salto.
  await page.evaluate(() => history.replaceState(history.state, '', location.pathname))
  await page.reload()
  const menu = page.locator('button[aria-controls="menu-movil"]')
  for (let count = 0; count < 7 && !await menu.evaluate(node => node === document.activeElement); count++) await page.keyboard.press('Tab')
  const focusStyle = await menu.evaluate(node => {
    const css = getComputedStyle(node)
    return { focused: node === document.activeElement, visible: node.matches(':focus-visible'), outlineWidth: css.outlineWidth, outlineStyle: css.outlineStyle, boxShadow: css.boxShadow }
  })
  checks.push({ label: 'El control móvil se alcanza con Tab y presenta un indicador', passed: focusStyle.focused && focusStyle.visible && ((focusStyle.outlineStyle !== 'none' && parseFloat(focusStyle.outlineWidth) > 0) || focusStyle.boxShadow !== 'none'), focusStyle })
  if (focusStyle.focused) {
    await page.keyboard.press('Enter')
    const explore = page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Explorar', exact: true })
    checks.push({ label: 'Enter abre el menú y comunica la expansión', passed: await menu.getAttribute('aria-expanded') === 'true' && await explore.isVisible() })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    checks.push({ label: 'Escape cierra el menú y devuelve el foco', passed: await menu.getAttribute('aria-expanded') === 'false' && await menu.evaluate(node => node === document.activeElement) })
  }
  const motion = await page.evaluate(() => ({ pref: matchMedia('(prefers-reduced-motion: reduce)').matches, scroll: getComputedStyle(document.documentElement).scrollBehavior }))
  checks.push({ label: 'La preferencia reduce desplazamientos animados', passed: motion.pref && motion.scroll === 'auto', motion })
  await reportBehavior(testInfo, 'teclado-movimiento.json', checks)
})

test('C7 · resumen de errores legible y foco en Libro de Reclamaciones', async ({ page, zoo }, testInfo) => {
  await page.goto(zoo.baseURL + '/libro-de-reclamaciones')
  const submit = page.getByRole('button', { name: 'Registrar reclamación', exact: true })
  await expect(submit).toBeEnabled()
  await page.locator('#claim-document_number').fill('123')
  await submit.focus()
  await page.keyboard.press('Enter')
  const error = page.getByRole('alert').filter({ hasText: 'Revisa los campos señalados' })
  await expect(error).toBeVisible()
  const details = await error.evaluate(node => ({
    notice: node.textContent.includes('El DNI debe contener 8 dígitos.'),
    focused: Boolean(document.activeElement?.contains(node)),
    inputAnnotated: document.getElementById('claim-document_number')?.getAttribute('aria-invalid') === 'true',
  }))
  await reportBehavior(testInfo, 'formulario-foco.json', [{ label: 'El mensaje no depende del color y recibe foco', passed: details.notice && details.focused && details.inputAnnotated, details }])
})

test.describe('C7 · entrada táctil', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('el menú y los controles del croquis responden a pulsaciones táctiles', async ({ page, zoo }, testInfo) => {
    await page.goto(zoo.baseURL)
    const menu = page.getByRole('button', { name: 'Abrir menú', exact: true })
    await menu.tap()
    await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Explorar', exact: true }).tap()
    const map = page.getByRole('region', { name: 'Croquis interactivo del zoológico', exact: true })
    const zoom = map.getByLabel('Nivel de zoom', { exact: true })
    await expect(zoom).toHaveText('100 %')
    const increase = map.getByRole('button', { name: 'Aumentar zoom', exact: true })
    const bounds = await increase.boundingBox()
    await increase.tap()
    await expect(zoom).toHaveText('150 %')
    await map.getByRole('button', { name: 'Reducir zoom', exact: true }).tap()
    await expect(zoom).toHaveText('100 %')
    await reportBehavior(testInfo, 'entrada-tactil.json', [{ label: 'Controles operables al toque; dimensión observada del control de zoom', passed: Boolean(bounds?.width >= 24 && bounds?.height >= 24), bounds }])
  })
})

test('C7 · explorar permite ampliar el texto base al 200 %', async ({ page, zoo }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(zoo.baseURL + '/explorar')
  const search = page.getByRole('searchbox', { name: 'Buscar por nombre o número' })
  await expect(search).toBeVisible()
  // Solo simula el ajuste de tamaño de texto raíz. No es zoom nativo ni certificación WCAG.
  const scale = await page.evaluate(async () => {
    const root = document.documentElement
    const initial = parseFloat(getComputedStyle(root).fontSize)
    root.style.setProperty('font-size', `${initial * 2}px`, 'important')
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return { initial, scaled: parseFloat(getComputedStyle(root).fontSize) }
  })
  await search.fill('Alpaca')
  const species = page.getByRole('link', { name: 'Alpaca', exact: true })
  await expect(species).toBeVisible()
  await species.scrollIntoViewIfNeeded()
  const bounds = await species.boundingBox()
  const layout = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
  await reportBehavior(testInfo, 'texto-200.json', [
    { label: 'Tamaño raíz duplicado', passed: scale.scaled === scale.initial * 2, scale },
    { label: 'Búsqueda operable y resultado visible sin desplazar toda la página horizontalmente', passed: layout.scroll <= layout.client + 1 && Boolean(bounds && bounds.x >= -1 && bounds.x + bounds.width <= layout.client + 1), layout, bounds },
  ])
})
