import { test, expect } from './fixture.mjs'

const panel = '/administracion/panel'
const slug = 'especie-e2e-laboratorio'
const speciesName = 'Especie educativa E2E'
const enclosureNumber = 701
const enclosureName = 'Recinto educativo E2E'

async function openManagement(page, zoo, role = 'admin') {
  await zoo.session(page, role)
  await page.goto(zoo.baseURL + panel)
  await expect(page.getByRole('heading', { name: 'Panel de gestión' })).toBeVisible()
  await expect(page.getByText(role === 'general' ? 'Administrador General' : 'Administrador del Zoológico', { exact: true })).toBeVisible()
}

async function openFauna(page) {
  const navigation = page.getByRole('navigation', { name: 'Secciones del panel de gestión' })
  await navigation.getByRole('button', { name: /^Fauna(?: \d+)?$/ }).click()
  await expect(page.getByRole('button', { name: 'Nueva ficha', exact: true })).toBeEnabled()
}

async function saveRecord(page, name) {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByText('Cambios guardados. El mapa y las fichas usan la información actualizada.', { exact: true })).toBeVisible()
}

async function publicContext(browser, zoo, testInfo) {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = testInfo.project.use
  const context = await browser.newContext({
    viewport, deviceScaleFactor, isMobile, hasTouch, userAgent, reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  await zoo.guard(context)
  return context
}

const attach = async (page, testInfo, name) =>
  testInfo.attach(name, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' })

test('C6-CA3 · visitante sin cuenta no puede abrir el panel', async ({ page, zoo }) => {
  await page.goto(zoo.baseURL + panel)
  await expect(page).toHaveURL(zoo.baseURL + '/administracion')
  await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Panel de gestión' })).toHaveCount(0)
})

test('C6-CA3 · colaborador entra a su espacio, no al administrador', async ({ page, zoo }, testInfo) => {
  await zoo.session(page, 'collaborator')
  await page.goto(zoo.baseURL + panel)
  await expect(page.getByRole('heading', { name: 'Acceso del personal', exact: true })).toBeVisible()
  await expect(page.getByRole('main').getByText('Colaborador', { exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Secciones del panel de gestión' })).toHaveCount(0)
  await attach(page, testInfo, 'colaborador-sin-panel-administrativo')
})

test('C6-CA3 · administrador crea recinto, edita borrador y publica la especie', async ({ page, zoo, browser }, testInfo) => {
  await openManagement(page, zoo)
  await openFauna(page)
  await page.getByRole('button', { name: /^Recintos \(\d+\)$/ }).click()
  await page.getByRole('button', { name: 'Nuevo recinto', exact: true }).click()
  await page.getByLabel('Número del recinto', { exact: true }).fill(String(enclosureNumber))
  await page.getByLabel('Nombre del recinto', { exact: true }).fill(enclosureName)
  await page.getByLabel('Mostrar un número en el mapa').check()
  await page.getByLabel('Posición X (0–1920)', { exact: true }).fill('1450')
  await page.getByLabel('Posición Y (0–1080)', { exact: true }).fill('700')
  await saveRecord(page, 'Guardar recinto')

  await page.getByRole('button', { name: `Editar recinto ${enclosureNumber}`, exact: true }).click()
  await page.getByLabel('Nombre del recinto', { exact: true }).fill(`${enclosureName} actualizado`)
  await saveRecord(page, 'Guardar recinto')
  const { rows: [enclosure] } = await zoo.db.query(
    'select id, name, version from public.zoo_enclosures where number = $1', [enclosureNumber],
  )
  expect(enclosure.name).toBe(`${enclosureName} actualizado`)
  expect(Number(enclosure.version)).toBeGreaterThan(1)

  await page.getByRole('button', { name: /^Fichas \(\d+\)$/ }).click()
  await page.getByRole('button', { name: 'Nueva ficha', exact: true }).click()
  await page.getByLabel('Nombre común', { exact: true }).fill(speciesName)
  await page.getByLabel('URL de la ficha (no cambia después de crearla)', { exact: true }).fill(slug)
  await page.getByLabel('Descripción', { exact: true }).fill('Ficha educativa creada por el recorrido E2E del laboratorio.')
  await page.locator('#species-uicn').selectOption('domestico')
  await saveRecord(page, 'Guardar ficha')
  expect((await zoo.db.query('select publication from public.zoo_species where slug = $1', [slug])).rows)
    .toEqual([{ publication: 'draft' }])

  const context = await publicContext(browser, zoo, testInfo)
  try {
    const visitor = await context.newPage()
    await visitor.goto(`${zoo.baseURL}/fauna/${slug}`)
    await expect(visitor.getByRole('heading', { name: 'Página no encontrada', exact: true })).toBeVisible()

    await page.getByRole('button', { name: `Editar ${speciesName}`, exact: true }).click()
    await page.getByLabel('Publicación', { exact: true }).selectOption('published')
    await page.getByLabel('Imagen principal (ruta o archivo subido)', { exact: true }).fill('/animals/alpaca.webp')
    await page.getByLabel(`${enclosureNumber}. ${enclosureName} actualizado`, { exact: true }).check()
    await page.getByRole('button', { name: 'Añadir pregunta', exact: true }).click()
    await page.locator('.fauna-question summary').filter({ hasText: 'Nueva pregunta' }).click()
    await page.getByLabel('Pregunta', { exact: true }).fill('¿Esta ficha tiene fines educativos?')
    await page.getByLabel('Opciones (una por línea)', { exact: true }).fill('Sí\nNo')
    await page.getByLabel('Explicación de la respuesta', { exact: true }).fill('Sirve para el recorrido educativo del laboratorio.')
    await saveRecord(page, 'Guardar ficha')

    await page.reload()
    await openFauna(page)
    await expect(page.getByRole('heading', { name: speciesName, exact: true })).toBeVisible()
    expect((await zoo.db.query(
      'select s.publication, e.enclosure_id from public.zoo_species s join public.zoo_species_enclosures e on e.species_slug = s.slug where s.slug = $1', [slug],
    )).rows).toEqual([{ publication: 'published', enclosure_id: enclosure.id }])

    await visitor.reload()
    await expect(visitor.getByRole('heading', { name: speciesName, exact: true })).toBeVisible()
    await expect(visitor.getByText('Disponible para la visita', { exact: true })).toBeVisible()
    await attach(visitor, testInfo, 'publicacion-visible-despues-de-recargar')
  } finally {
    await context.close()
  }
})

test('C6-CA3 · tarifa editada en el panel se refleja en una visita pública nueva', async ({ page, zoo, browser }, testInfo) => {
  await openManagement(page, zoo)
  await page.getByRole('navigation', { name: 'Secciones del panel de gestión' })
    .getByRole('button', { name: /^Tarifas(?: \d+)?$/ }).click()
  const tariffs = page.getByRole('region', { name: 'Gestión de tarifas', exact: true })
  const price = tariffs.locator('#price-adulto')
  await expect(price).toHaveValue('8')
  await price.fill('9.25')
  await tariffs.getByTestId('tariff-save').click()
  await expect(page.getByRole('status').filter({ hasText: 'Tarifas actualizadas' })).toBeVisible()
  const { rows: [item] } = await zoo.db.query('select price from public.tariff_overrides where id = $1', ['adulto'])
  expect(Number(item.price)).toBe(9.25)

  const context = await publicContext(browser, zoo, testInfo)
  try {
    const visitor = await context.newPage()
    await visitor.goto(zoo.baseURL + '/entradas')
    const group = visitor.getByRole('region', { name: 'Ingreso de visitantes' })
    const adult = group.locator('.tickets-price-list > div').filter({ has: visitor.getByText('Adulto', { exact: true }) })
    await expect(adult).toContainText('S/ 9.25')
    await attach(visitor, testInfo, 'tarifa-publica-actualizada')
  } finally {
    await context.close()
  }
})

test('C6-CA3/CA4 · general invita, revoca, verifica auditoría en la base y cierra sesión', async ({ page, zoo, browser }, testInfo) => {
  await openManagement(page, zoo, 'general')
  await page.getByRole('button', { name: 'Personal', exact: true }).click()
  const personal = page.getByRole('region', { name: 'Gestión de personal', exact: true })
  const email = 'revocable-e2e@unsch.edu.pe'
  await expect(personal.getByRole('button', { name: 'Agregar', exact: true })).toBeEnabled()
  await personal.getByLabel('Correo institucional').fill(email)
  await personal.getByRole('combobox', { name: 'Rol' }).selectOption('administrador_zoologico')
  await personal.getByRole('button', { name: 'Agregar', exact: true }).click()
  const account = personal.getByRole('listitem').filter({ hasText: email })
  await expect(account).toContainText('Invitación pendiente')
  await expect(account).toContainText('Administrador del Zoológico')
  expect((await zoo.db.query('select role from public.staff_invitations where email = $1', [email])).rows)
    .toEqual([{ role: 'administrador_zoologico' }])
  await attach(page, testInfo, 'invitacion-sintetica-persistida')
  await account.getByRole('button', { name: 'Revocar acceso' }).click()
  await account.getByRole('button', { name: 'Confirmar revocación' }).click()
  await expect(account).toHaveCount(0)
  expect((await zoo.db.query('select email from public.staff_invitations where email = $1', [email])).rows).toEqual([])
  expect((await zoo.db.query('select operation from public.staff_audit where target_email = $1 order by id', [email])).rows)
    .toEqual([{ operation: 'invite' }, { operation: 'cancel_invite' }])

  const context = await publicContext(browser, zoo, testInfo)
  try {
    const collaborator = await context.newPage()
    await zoo.session(collaborator, 'collaborator')
    await collaborator.goto(zoo.baseURL + panel)
    await expect(collaborator.getByRole('heading', { name: 'Acceso del personal', exact: true })).toBeVisible()
    const current = personal.getByRole('listitem').filter({ hasText: 'collaborator@unsch.edu.pe' })
    await expect(current).toContainText('Colaborador · Activo')
    await current.getByRole('button', { name: 'Revocar acceso' }).click()
    await current.getByRole('button', { name: 'Confirmar revocación' }).click()
    await expect(current).toHaveCount(0)
    expect((await zoo.db.query('select role from public.photo_admins where email = $1', ['collaborator@unsch.edu.pe'])).rows).toEqual([])
    expect((await zoo.db.query("select operation from public.staff_audit where target_email = $1 and operation = 'revoke'", ['collaborator@unsch.edu.pe'])).rows)
      .toEqual([{ operation: 'revoke' }])
    await collaborator.reload()
    await expect(collaborator).toHaveURL(zoo.baseURL + '/administracion')
  } finally {
    await context.close()
  }

  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page).toHaveURL(zoo.baseURL + '/')
  await page.goto(zoo.baseURL + panel)
  await expect(page).toHaveURL(zoo.baseURL + '/administracion')
  await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible()
})
