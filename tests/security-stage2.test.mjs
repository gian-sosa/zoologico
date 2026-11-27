import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { signOutCurrentSession } from '../src/features/auth/sign-out.ts'

test('logout: cierra exclusivamente la sesión local y espera la confirmación', async () => {
  const calls = []
  let finish
  const pending = signOutCurrentSession({ auth: { signOut: options => {
    calls.push(options)
    return new Promise(resolve => { finish = resolve })
  } } })
  let completed = false
  pending.then(() => { completed = true })
  await Promise.resolve()
  assert.equal(completed, false)
  assert.deepEqual(calls, [{ scope: 'local' }])
  finish({ error: null })
  await pending
  assert.equal(completed, true)
})

test('logout: propaga errores devueltos por SDK y rechazos, permite cliente no configurado', async () => {
  const failure = new Error('Fallo simulado')
  await assert.rejects(signOutCurrentSession({ auth: { signOut: async () => ({ error: failure }) } }), failure)
  await assert.rejects(signOutCurrentSession({ auth: { signOut: async () => { throw failure } } }), failure)
  await signOutCurrentSession(null)
})

test('cabeceras: conserva rewrite SPA y aplica protecciones sin bloquear scripts ni conexiones', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  const fallback = config.rewrites.at(-1)
  assert.equal(fallback.destination, '/index.html')
  const matchesFallback = new RegExp(`^${fallback.source}$`)
  for (const path of ['/', '/entradas', '/fauna/puma']) assert.ok(matchesFallback.test(path), path)
  for (const path of ['/api/fauna', '/llms.txt', '/robots.txt', '/.well-known/ard.json', '/.well-known/ai-catalog.json']) {
    assert.equal(matchesFallback.test(path), false, `${path} no debe devolver index.html`)
  }
  for (const endpoint of ['fauna', 'fauna-media', 'documents', 'claims', 'tariffs']) {
    assert.deepEqual(config.rewrites.find(rule => rule.source === `/api/${endpoint}`), { source: `/api/${endpoint}`, destination: `/api/index?__route=${endpoint}` })
  }
  assert.equal(config.headers[0].source, '/(.*)')
  const headers = new Map(config.headers[0].headers.map(({ key, value }) => [key.toLowerCase(), value]))
  assert.equal(headers.get('x-content-type-options'), 'nosniff')
  assert.equal(headers.get('x-frame-options'), 'DENY')
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
  assert.match(headers.get('permissions-policy'), /camera=\(\).*microphone=\(\).*geolocation=\(\)/)
  assert.equal(headers.get('content-security-policy'), "base-uri 'self'; object-src 'none'; frame-ancestors 'none'")
  const report = headers.get('content-security-policy-report-only')
  assert.match(report, /script-src 'self'/)
  assert.match(report, /connect-src 'self' https:\/\/\*\.supabase\.co wss:\/\/\*\.supabase\.co/)
  assert.match(report, /img-src 'self' data: blob:/)
  assert.match(report, /media-src 'self' blob:/)
})
