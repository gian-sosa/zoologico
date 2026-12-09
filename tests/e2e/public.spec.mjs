import { test, expect } from './fixture.mjs'

function localResponse(zoo, pathname, method = 'GET') {
  const base = new URL(zoo.baseURL)
  return value => {
    const url = new URL(value.url())
    return url.origin === base.origin && url.pathname === pathname && value.request().method() === method
  }
}

async function navigate(page, label) {
  const nav = page.getByRole('navigation', { name: 'Navegación principal' })
  const toggle = nav.getByRole('button', { name: 'Abrir menú', exact: true })
  await expect(nav).toBeVisible()
  if (await toggle.isVisible()) await toggle.click()
  await nav.getByRole('link', { name: label, exact: true }).click()
}

// Página PDF sintética válida, con tabla de referencias calculada.
function localPdf() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Resources << >> >>',
  ]
  let source = '%PDF-1.4\n'
  const offsets = objects.map((object, i) => {
    const offset = Buffer.byteLength(source)
    source += `${i + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const xref = Buffer.byteLength(source)
  source += 'xref\n0 4\n0000000000 65535 f \n'
  for (const offset of offsets) source += `${String(offset).padStart(10, '0')} 00000 n \n`
  return Buffer.from(source + `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
}

test('C6-CA1 · inicio, búsqueda, croquis, zoom, ficha pública y borrador', async ({ page, zoo }) => {
  await page.goto(zoo.baseURL)
  const [response] = await Promise.all([
    page.waitForResponse(localResponse(zoo, '/api/fauna')),
    navigate(page, 'Explorar'),
  ])
  expect(response.status()).toBe(200)
  const catalog = await response.json()
  expect(catalog.species.some(record => record.slug === 'alpaca' && record.publication === 'published')).toBe(true)
  expect(catalog.species.some(record => record.slug === 'vizcacha')).toBe(false)
  const { rows } = await zoo.db.query("select slug, publication from public.zoo_species where slug in ('alpaca','vizcacha') order by slug")
  expect(rows).toEqual([{ slug: 'alpaca', publication: 'published' }, { slug: 'vizcacha', publication: 'draft' }])

  const croquis = page.getByRole('region', { name: 'Croquis interactivo del zoológico', exact: true })
  const zoom = croquis.getByLabel('Nivel de zoom', { exact: true })
  await expect(croquis).toBeVisible()
  await expect(zoom).toHaveText('100 %')
  await croquis.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await expect(zoom).toHaveText('150 %')
  await croquis.getByRole('button', { name: 'Reducir zoom', exact: true }).click()
  await expect(zoom).toHaveText('100 %')
  await croquis.getByRole('button', { name: 'Aumentar zoom', exact: true }).click()
  await croquis.getByRole('button', { name: 'Ajustar', exact: true }).click()
  await expect(zoom).toHaveText('100 %')

  const search = page.getByRole('searchbox', { name: 'Buscar por nombre o número' })
  await search.fill('Vizcacha')
  await expect(page.getByRole('heading', { name: 'No encontramos especies con esa búsqueda.' })).toBeVisible()
  await search.fill('Alpaca')
  await expect(page.getByRole('link', { name: 'Alpaca', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ubicar Alpaca en el mapa', exact: true }).click()
  const recinto = page.locator('#croquis a[aria-label^="Recinto 2:"]')
  await expect(recinto).toBeVisible()
  await expect(recinto).toHaveClass(/is-highlighted/)
  await search.fill('Alpaca')
  await page.getByRole('link', { name: 'Alpaca', exact: true }).click()
  await expect(page).toHaveURL(/\/fauna\/alpaca$/)
  await expect(page.getByRole('heading', { name: 'Alpaca', exact: true, level: 1 })).toBeVisible()
  await page.goto(new URL('/fauna/vizcacha', zoo.baseURL).href)
  await expect(page.getByRole('heading', { name: 'Página no encontrada', exact: true, level: 1 })).toBeVisible()
})

test('C6-CA1 · tarifas y equipo aparecen desde PostgreSQL', async ({ page, zoo }) => {
  await page.goto(zoo.baseURL)
  await navigate(page, 'Entradas')
  await expect(page).toHaveURL(/\/entradas$/)
  const adult = page.locator('#tarifas dl > div').filter({ has: page.getByText('Adulto', { exact: true }) })
  await expect(adult.locator('dd')).toHaveText('S/ 8.00')
  await navigate(page, 'Nosotros')
  await expect(page).toHaveURL(/\/nosotros$/)
  await expect(page.getByRole('heading', { name: 'Persona E2E', exact: true })).toBeVisible()
  expect((await zoo.db.query("select price::int from public.tariff_overrides where id = 'adulto'")).rows).toEqual([{ price: 8 }])
  expect((await zoo.db.query("select nombre from public.nosotros where nombre = 'Persona E2E'")).rows).toEqual([{ nombre: 'Persona E2E' }])
})

for (const withPdf of [false, true]) {
  test(`C6-CA2 · Mesa de Partes recibe y persiste ${withPdf ? 'con PDF' : 'sin PDF'}`, async ({ page, zoo }) => {
    await zoo.session(page, 'visitor')
    await page.goto(new URL('/mesadepartes', zoo.baseURL).href)
    const subject = `Solicitud sintética CA2 ${withPdf ? 'con PDF' : 'sin PDF'}`
    await page.locator('#mp-name').fill('Visitante ficticio E2E')
    await page.locator('#mp-email').fill('visitante@example.test')
    await page.locator('#mp-subject').fill(subject)
    await page.locator('#mp-message').fill('Texto sintético de prueba para confirmar la recepción local.')
    await page.locator('#mp-consent').check()
    if (withPdf) {
      await page.locator('#mp-attachment').setInputFiles({
        name: 'documento-ficticio.pdf', mimeType: 'application/pdf', buffer: localPdf(),
      })
      await expect(page.getByText(/documento-ficticio\.pdf/)).toBeVisible()
    }

    const [response] = await Promise.all([
      page.waitForResponse(localResponse(zoo, '/api/documents', 'POST')),
      page.getByRole('button', { name: 'Enviar documento', exact: true }).click(),
    ])
    expect(response.status()).toBe(201)
    const { id } = await response.json()
    await expect(page.getByRole('heading', { name: 'Tu documento fue recibido', exact: true })).toBeVisible()
    await expect(page.getByText(id, { exact: true })).toBeVisible()

    const { rows } = await zoo.db.query('select id,subject,submission_status,attachment_path from public.discount_requests where id = $1', [id])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id, subject, submission_status: 'received' })
    if (withPdf) {
      expect(rows[0].attachment_path).toMatch(new RegExp(`/${id}\\.pdf$`))
      expect(zoo.objects.get(`request-documents/${rows[0].attachment_path}`)).toEqual(localPdf())
    } else {
      expect(rows[0].attachment_path).toBeNull()
    }
  })
}

test('C6-CA2 · Libro valida y recupera la misma constancia después de perder la respuesta', async ({ page, zoo }) => {
  await page.goto(new URL('/libro-de-reclamaciones', zoo.baseURL).href)
  const submit = page.getByRole('button', { name: 'Registrar reclamación', exact: true })
  await expect(submit).toBeEnabled()
  await page.locator('#claim-document_number').fill('123')
  await submit.click()
  await expect(page.locator('#claim-document_number-error')).toHaveText('El DNI debe contener 8 dígitos.')
  const query = (key) => key
    ? zoo.db.query('select code,submission_key,receipt_email_status from public.consumer_claims where submission_key = $1', [key])
    : zoo.db.query('select code from public.consumer_claims where details->>\'name\' = $1', ['Persona ficticia CA2'])
  expect((await query()).rows).toHaveLength(0)

  await page.locator('#claim-name').fill('Persona ficticia CA2')
  await page.locator('#claim-document_type').selectOption('Otro')
  await page.locator('#claim-document_number').fill('FIXTURE-CA2')
  await page.locator('#claim-address').fill('Domicilio sintético, solo pruebas')
  await page.locator('#claim-item_description').fill('Servicio local ficticio')
  await page.locator('#claim-detail').fill('Detalle sintético del flujo de reclamaciones.')
  await page.locator('#claim-request').fill('Confirmar el registro de la prueba.')
  await page.locator('#claim-response_channel').selectOption('Domicilio')
  await page.locator('#claim-conformity').check()

  // Fallo de transporte después de guardar: la aplicación no recibe el 201.
  // Se usa la URL local exacta y no se permiten redirecciones en esta petición.
  const claimUrl = new URL('/api/claims', zoo.baseURL).href
  let first, firstStatus, sent = []
  await page.route(claimUrl, async route => {
    const request = route.request()
    if (request.method() !== 'POST') return route.fallback()
    sent.push(request.postDataJSON())
    if (sent.length !== 1) return route.fallback()
    const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: 10000 })
    firstStatus = response.status()
    first = await response.json()
    return route.abort('failed')
  })
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('se conservará el identificador del envío para evitar duplicados')
  expect(firstStatus).toBe(201)
  expect(first.code).toBeTruthy()
  const key = sent[0].submission_key
  expect((await query(key)).rows).toEqual([
    { code: first.code, submission_key: key, receipt_email_status: 'not_requested' },
  ])
  await expect(page.locator('#claim-name')).toHaveValue('Persona ficticia CA2')
  await expect(page.locator('#claim-request')).toHaveValue('Confirmar el registro de la prueba.')
  await expect(page.locator('#claim-conformity')).toBeChecked()

  const [response] = await Promise.all([
    page.waitForResponse(localResponse(zoo, '/api/claims', 'POST')),
    submit.click(),
  ])
  expect(response.status()).toBe(201)
  const receipt = await response.json()
  expect(receipt.code).toBe(first.code)
  expect(sent).toHaveLength(2)
  expect(sent[1]).toEqual(sent[0])
  await expect(page.getByRole('heading', { name: 'Reclamación registrada', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: `Hoja de Reclamación ${first.code}`, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Imprimir / Guardar como PDF', exact: true })).toBeVisible()
  expect((await query()).rows).toEqual([{ code: first.code }])
})
