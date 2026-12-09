import { test, expect } from './fixture.mjs'

async function openAdmin(page, zoo) {
  await zoo.session(page, 'admin')
  await page.goto(`${zoo.baseURL}/administracion/panel`)
  return page.getByRole('navigation', { name: 'Secciones del panel de gestión' })
}

// Auth uses sessionStorage: an independent tab with no opener has its own session,
// while reusing the already guarded context with the current device settings.
async function inPublicPage(context, run) {
  const publicPage = await context.newPage()
  try {
    await publicPage.bringToFront()
    return await run(publicPage)
  } finally {
    await publicPage.close()
  }
}

async function attachProof(testInfo, label, page) {
  await testInfo.attach(label, { body: await page.screenshot({ timeout: 5000 }), contentType: 'image/png' })
}

// Build a synthetic image in the browser, exercising the real PNG → WebP path on upload.
async function profilePhoto(page, color) {
  const data = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, 48, 64)
    return canvas.toDataURL('image/png').split(',')[1]
  }, color)
  return { name: 'retrato-de-prueba.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}

async function persistedTeamPath(zoo, name) {
  const { rows } = await zoo.db.query('select foto_path from public.nosotros where nombre = $1', [name])
  expect(rows).toHaveLength(1)
  expect(rows[0].foto_path).toMatch(/^[0-9a-f-]{36}\.webp$/)
  return rows[0].foto_path
}

async function expectPublicProfile(page, { name, occupation, biography, path }) {
  const profile = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
  await expect(profile.getByText(occupation, { exact: true })).toBeVisible()
  await expect(profile.getByText(biography, { exact: true })).toBeVisible()
  const photo = profile.getByRole('img', { name: `Retrato de ${name}` })
  await photo.scrollIntoViewIfNeeded()
  await expect(photo).toHaveAttribute('src', new RegExp(`/storage/v1/object/public/nosotros/${path.replace('.', '\\.')}$`))
  await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBe(48)
}

test('Nosotros: un administrador publica, edita y elimina un perfil y su foto', async ({ page, context, zoo }, testInfo) => {
  const original = { name: 'Perfil de conservación E2E', occupation: 'Guía sintética', biography: 'Perfil sintético para verificar la publicación del equipo institucional.' }
  const updated = { name: 'Perfil actualizado E2E', occupation: 'Cuidador sintético', biography: 'Biografía actualizada mediante la edición en el panel de pruebas.' }
  const navigation = await openAdmin(page, zoo)
  await navigation.getByRole('button', { name: 'Nosotros', exact: true }).click()
  const team = page.getByRole('region', { name: 'Gestión de Nosotros' })
  await expect(team.getByRole('heading', { name: 'Persona E2E', exact: true })).toBeVisible()

  async function fillAndSave(profile, color) {
    await team.getByLabel('Nombre', { exact: true }).fill(profile.name)
    await team.getByLabel('Ocupación').fill(profile.occupation)
    await team.getByLabel('Breve biografía').fill(profile.biography)
    await team.getByLabel('Fotografía').setInputFiles(await profilePhoto(page, color))
    await team.getByRole('button', { name: 'Guardar perfil' }).click()
    await expect(team.getByRole('status').filter({ hasText: 'Perfil guardado. Ya está disponible en Nosotros.' })).toBeVisible()
  }

  await team.getByRole('button', { name: 'Agregar trabajador' }).click()
  await fillAndSave(original, '#227849')
  original.path = await persistedTeamPath(zoo, original.name)
  expect(zoo.objects.has(`nosotros/${original.path}`)).toBe(true)

  await inPublicPage(context, async (publicPage) => {
    await publicPage.goto(`${zoo.baseURL}/nosotros`)
    await expectPublicProfile(publicPage, original)

    await page.bringToFront()
    await team.getByRole('button', { name: `Editar a ${original.name}`, exact: true }).click()
    await fillAndSave(updated, '#345982')
    updated.path = await persistedTeamPath(zoo, updated.name)
    expect(updated.path).not.toBe(original.path)
    expect(zoo.objects.has(`nosotros/${updated.path}`)).toBe(true)
    expect(zoo.objects.has(`nosotros/${original.path}`)).toBe(false)
    await publicPage.bringToFront()
    await publicPage.reload()
    await expectPublicProfile(publicPage, updated)
    await attachProof(testInfo, 'Perfil editado en la página pública', publicPage)
    await expect(publicPage.getByRole('heading', { name: original.name, exact: true })).toHaveCount(0)

    await page.bringToFront()
    page.once('dialog', dialog => dialog.accept())
    await team.getByRole('button', { name: `Eliminar a ${updated.name}`, exact: true }).click()
    await expect(team.getByRole('status').filter({ hasText: /^Perfil eliminado\.$/ })).toBeVisible()
    expect(zoo.objects.has(`nosotros/${updated.path}`)).toBe(false)
    const { rows } = await zoo.db.query('select nombre from public.nosotros where nombre in ($1, $2)', [original.name, updated.name])
    expect(rows).toEqual([])

    await publicPage.bringToFront()
    await publicPage.reload()
    await expect(publicPage.getByRole('heading', { name: 'Persona E2E', exact: true })).toBeVisible()
    await expect(publicPage.getByRole('heading', { name: updated.name, exact: true })).toHaveCount(0)
  })
})

test('Mesa de Partes: el envío ciudadano llega a la bandeja del administrador', async ({ page, context, zoo }, testInfo) => {
  const sender = 'Remitente sintético E2E'
  const email = 'mesa-e2e@example.test'
  const subject = 'Solicitud de visita educativa E2E'
  const message = 'Solicito orientación para una visita educativa de prueba al parque zoológico.'
  const code = await inPublicPage(context, async (publicPage) => {
    await zoo.session(publicPage, 'visitor')
    await publicPage.goto(`${zoo.baseURL}/mesadepartes`)
    await publicPage.locator('#mp-name').fill(sender)
    await publicPage.locator('#mp-email').fill(email)
    await publicPage.locator('#mp-subject').fill(subject)
    await publicPage.locator('#mp-message').fill(message)
    await publicPage.locator('#mp-consent').check()
    await publicPage.getByRole('button', { name: 'Enviar documento' }).click()
    await expect(publicPage.getByRole('heading', { name: 'Tu documento fue recibido' })).toBeVisible()
    await attachProof(testInfo, 'Constancia pública de Mesa de Partes', publicPage)
    return (await publicPage.getByText('Código de registro', { exact: true }).locator('..').locator('dd').innerText()).trim()
  })
  expect(code).not.toBe('')
  const { rows } = await zoo.db.query('select id::text, submission_status from public.discount_requests where subject = $1', [subject])
  expect(rows).toEqual([{ id: code, submission_status: 'received' }])
  const navigation = await openAdmin(page, zoo)
  await navigation.getByRole('button', { name: 'Solicitudes', exact: true }).click()
  const document = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: subject, exact: true }) })
  await expect(document.getByText(sender, { exact: true })).toBeVisible()
  await expect(document.getByText(email, { exact: true })).toBeVisible()
  await expect(document.getByText(message, { exact: false })).toBeVisible()
})

test('Libro de Reclamaciones: la hoja ciudadana llega a la bandeja del administrador', async ({ page, context, zoo }, testInfo) => {
  const name = 'Consumidor sintético E2E'
  const detail = 'Detalle sintético de un incidente durante una visita de prueba.'
  const request = 'Solicito la revisión del incidente de prueba indicado.'
  const code = await inPublicPage(context, async (publicPage) => {
    await publicPage.goto(`${zoo.baseURL}/libro-de-reclamaciones`)
    for (const [field, value] of Object.entries({
      name, document_number: '00000012', address: 'Dirección sintética 123',
      item_description: 'Visita educativa de prueba', detail, request,
    })) {
      await publicPage.locator(`#claim-${field}`).fill(value)
    }
    await publicPage.locator('#claim-response_channel').selectOption('Domicilio')
    await publicPage.locator('#claim-conformity').check()
    await publicPage.getByRole('button', { name: 'Registrar reclamación' }).click()
    await expect(publicPage.getByRole('heading', { name: 'Reclamación registrada' })).toBeVisible()
    await attachProof(testInfo, 'Constancia pública de reclamación', publicPage)
    const heading = publicPage.getByRole('heading', { name: /^Hoja de Reclamación LR-/ })
    return (await heading.innerText()).trim().replace('Hoja de Reclamación ', '')
  })
  expect(code).toMatch(/^LR-\d{10}$/)
  const { rows } = await zoo.db.query("select code, details->>'detail' as detail, receipt_email_status from public.consumer_claims where code = $1", [code])
  expect(rows).toEqual([{ code, detail, receipt_email_status: 'not_requested' }])

  const navigation = await openAdmin(page, zoo)
  await navigation.getByRole('button', { name: 'Reclamaciones', exact: true }).click()
  const inbox = page.getByRole('region', { name: 'Bandeja del Libro de Reclamaciones' })
  const claim = inbox.getByRole('listitem').filter({ has: page.getByText(code, { exact: true }) })
  await expect(claim.getByText(name, { exact: true }).filter({ visible: true })).toBeVisible()
  await expect(claim.getByText('Pendiente de respuesta', { exact: true })).toBeVisible()
  await claim.getByText('Consultar hoja completa y datos del consumidor', { exact: true }).click()
  await expect(claim.getByText(detail, { exact: true })).toBeVisible()
  await expect(claim.getByText(request, { exact: true })).toBeVisible()
})
