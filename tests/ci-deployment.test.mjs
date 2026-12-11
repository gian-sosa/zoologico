import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { verifyDeployment } from '../scripts/verify-deployment.mjs'
import { createRouter } from '../server/app/router.mjs'

const sha = 'a'.repeat(40)
const options = { baseUrl: 'https://fixture.invalid', expectedSha: sha }
function fixture({ release = sha, status = 200, catalog = { species: [], enclosures: [] } } = {}) {
  const calls = []
  return {
    calls,
    fetchImpl: async (url, init) => {
      calls.push({ url, init })
      if (new URL(url).pathname === '/') return new Response('<div id="root"></div>', { headers: { 'content-type': 'text/html' } })
      if (url.includes('/api/fauna')) return Response.json(catalog, { status, headers: { 'x-release-sha': release } })
      return Response.json({ ready: false })
    },
  }
}

test('CD: smoke solo lee rutas públicas y distingue libro deshabilitado de fallo HTTP', async () => {
  const mock = fixture()
  const result = await verifyDeployment({ ...options, ...mock })
  assert.equal(result.sha, sha)
  assert.equal(result.claimsReady, false)
  assert.match(result.warning, /deshabilitado/)
  assert.equal(mock.calls.length, 4)
  assert.equal(mock.calls[0].init.method, 'HEAD')
  assert.ok(mock.calls.every(({ init }) => !init.body && !init.headers && init.redirect === 'manual'))
})

test('CD: espera acotada de promoción usa HEAD sin consultar datos de Supabase', async () => {
  const mock = fixture()
  let heads = 0, pauses = 0
  const fetchImpl = async (url, init) => {
    if (init.method === 'HEAD' && ++heads === 1) return new Response(null, { status: 405 })
    return mock.fetchImpl(url, init)
  }
  await verifyDeployment({
    ...options, fetchImpl, releaseAttempts: 2, pause: async () => { pauses++ },
  })
  assert.equal(heads, 2)
  assert.equal(pauses, 1)
})

test('CD: smoke rechaza revisión ajena, HTML de fallback, error HTTP y configuración insegura', async () => {
  for (const input of [{ release: 'b'.repeat(40) }, { catalog: {} }, { status: 503 }]) {
    await assert.rejects(verifyDeployment({ ...options, ...fixture(input) }))
  }
  let calls = 0
  const fetchImpl = async () => { calls++; throw new Error('No debe consultar') }
  for (const override of [{ expectedSha: '' }, { baseUrl: 'http://fixture.invalid' }, { baseUrl: 'https://user:pass@fixture.invalid' }]) {
    await assert.rejects(verifyDeployment({ ...options, ...override, fetchImpl }))
  }
  assert.equal(calls, 0)
  await assert.rejects(verifyDeployment({
    ...options,
    fetchImpl: async (_url, init) => init.method === 'HEAD'
      ? new Response(null, { status: 405, headers: { 'x-release-sha': sha } })
      : new Response('<html>404</html>', { headers: { 'content-type': 'text/html' } }),
  }), /entrada React/)
})

test('CD: API identifica solo SHA válido, nunca otros valores del entorno', async () => {
  const old = process.env.VERCEL_GIT_COMMIT_SHA
  try {
    for (const value of [sha, 'valor-invalido']) {
      process.env.VERCEL_GIT_COMMIT_SHA = value
      const headers = {}
      const router = createRouter(new Map([['/api/fauna', async () => {}]]))
      await router({ url: '/api/fauna' }, { setHeader(k, v) { headers[k] = v } })
      assert.equal(headers['X-Release-Sha'], value === sha ? sha : undefined)
    }
  } finally {
    if (old === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA
    else process.env.VERCEL_GIT_COMMIT_SHA = old
  }
})

test('CI: acciones fijadas por SHA, privilegios mínimos y separación de validación/smoke', async () => {
  const workflow = await readFile(new URL('../.github/workflows/modular-architecture.yml', import.meta.url), 'utf8')
  const smoke = await readFile(new URL('../.github/workflows/production-smoke.yml', import.meta.url), 'utf8')
  const actions = [...`${workflow}\n${smoke}`.matchAll(/uses:\s+([^\s]+)/g)].map(match => match[1])
  assert.ok(actions.length >= 3)
  assert.ok(actions.every(action => /@[a-f0-9]{40}$/.test(action)))
  assert.match(workflow, /permissions:\s+contents: read/)
  assert.doesNotMatch(workflow, /pull_request_target:|secrets\.|continue-on-error:\s*true/)
  assert.doesNotMatch(workflow, /deployment_status:/)
  assert.doesNotMatch(smoke, /^\s+validate:/m)
  // Vercel actualmente registra Production con production_environment=false.
  assert.match(smoke, /deployment\.environment == 'Production'/)
  assert.match(smoke, /deployment\.creator\.login == 'vercel\[bot\]'/)
  assert.match(workflow, /persist-credentials: false/)
  assert.match(smoke, /node scripts\/verify-deployment\.mjs/)
})

test('CI: Lighthouse solo se ejecuta si Chromium se instaló correctamente', async () => {
  const workflow = await readFile(new URL('../.github/workflows/modular-architecture.yml', import.meta.url), 'utf8')
  assert.match(workflow, /id: chromium\s+run: npx playwright install --with-deps chromium/)
  assert.match(workflow, /if: \$\{\{ !cancelled\(\) && steps\.chromium\.outcome == 'success' \}\}\s+run: npm run audit:ux/)
})
