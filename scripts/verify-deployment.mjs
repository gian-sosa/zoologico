import assert from 'node:assert/strict'
import { appendFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

/** Solo lecturas públicas. No prueba login, escritura, correo ni carga. */
export async function verifyDeployment({ baseUrl, expectedSha, fetchImpl = fetch, releaseAttempts = 1, pause = sleep }) {
  const origin = new URL(baseUrl)
  assert.ok(!origin.username && !origin.password && origin.pathname === '/' && !origin.search && !origin.hash,
    'Usar un origen sin ruta, consulta ni credenciales')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
  assert.ok(origin.protocol === 'https:' || (local && origin.protocol === 'http:'), 'El destino remoto requiere HTTPS')
  assert.match(expectedSha ?? '', /^[a-f0-9]{40}$/i, 'EXPECTED_SHA debe identificar el commit publicado')

  // El evento puede llegar mientras termina la promoción. HEAD pasa por el
  // router (405 esperado), identifica versión y no consulta Supabase.
  let releaseSha
  for (let attempt = 0; attempt < releaseAttempts; attempt++) {
    try {
      const release = await fetchImpl(`${origin.origin}/api/fauna?refresh=${Date.now()}`, {
        method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(3000),
      })
      releaseSha = release.headers.get('x-release-sha')
    } catch {
      releaseSha = null
    }
    if (releaseSha === expectedSha) break
    if (attempt < releaseAttempts - 1) await pause(2000)
  }
  assert.equal(releaseSha, expectedSha, 'No se observó la revisión esperada en el dominio público')

  async function read(path) {
    const response = await fetchImpl(`${origin.origin}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    })
    assert.equal(response.status, 200, `${path}: se esperaba HTTP 200`)
    return response
  }

  const home = await read('/')
  assert.match(home.headers.get('content-type') ?? '', /text\/html/i)
  assert.match(await home.text(), /id=["']root["']/, 'La portada no contiene la entrada React')

  // Una lectura forzada evita verificar una respuesta CDN de la revisión anterior.
  const fauna = await read(`/api/fauna?refresh=${Date.now()}`)
  assert.equal(fauna.headers.get('x-release-sha'), expectedSha,
    'La API pública no corresponde al commit esperado; revisar despliegue o uno posterior')
  const catalog = await fauna.json()
  assert.ok(Array.isArray(catalog.species) && Array.isArray(catalog.enclosures), 'Catálogo inválido')

  const claims = await (await read('/api/claims')).json()
  assert.equal(typeof claims.ready, 'boolean', 'El libro no comunica su disponibilidad')
  return {
    baseUrl: origin.origin,
    sha: expectedSha,
    species: catalog.species.length,
    enclosures: catalog.enclosures.length,
    claimsReady: claims.ready,
    warning: claims.ready ? null : 'Libro deshabilitado por configuración; no se comprobó recepción.',
  }
}

async function main() {
  const report = { at: new Date().toISOString(), ok: false }
  try {
    Object.assign(report, await verifyDeployment({
      baseUrl: process.env.SMOKE_BASE_URL || 'https://www.zoototorilla.lat',
      expectedSha: process.env.EXPECTED_SHA,
      releaseAttempts: 30,
    }), { ok: true })
  } catch (error) {
    report.error = error.message
    process.exitCode = 1
  }
  console.log(JSON.stringify(report, null, 2))
  if (process.env.SMOKE_REPORT_PATH) {
    await writeFile(process.env.SMOKE_REPORT_PATH, JSON.stringify(report, null, 2))
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY,
      `## Smoke de producción\n\nResultado: ${report.ok ? 'aprobado' : 'fallido'}.\n\n\`\`\`json\n${JSON.stringify(report, null, 2)}\n\`\`\`\n`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
