import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

test('Vite: rutas SPA y API unificada funcionan sin enviar configuración privada al cliente', async () => {
  const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY']
  const old = keys.map(key => process.env[key])
  keys.forEach(key => { process.env[key] = '' })
  let server
  try {
    // Esta prueba HTTP no necesita precargas de módulos pendientes al cerrar Vite.
    server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, preTransformRequests: false } })
    await server.listen()
    const base = `http://127.0.0.1:${server.httpServer.address().port}`
    for (const route of ['/', '/explorar', '/explora', '/mapa', '/croquis', '/fauna/puma', '/entradas', '/mesadepartes', '/libro-de-reclamaciones', '/nosotros', '/administracion', '/administracion/panel']) {
      const response = await fetch(base + route)
      assert.equal(response.status, 200, route)
      assert.match(await response.text(), /id="root"/, route)
    }
    const llms = await fetch(base + '/llms.txt')
    assert.equal(llms.status, 200)
    assert.match(llms.headers.get('content-type'), /text\/plain/)
    const guidance = await llms.text()
    assert.match(guidance, /^# Parque Zoológico La Totorilla$/m)
    const publicLinks = [...guidance.matchAll(/\]\((https:\/\/www\.zoototorilla\.lat\/[^)]*)\)/g)]
    assert.ok(publicLinks.length >= 6)
    assert.doesNotMatch(guidance, /<!doctype|<html/i)
    const robots = await fetch(base + '/robots.txt')
    assert.equal(robots.status, 200)
    assert.match(robots.headers.get('content-type'), /text\/plain/)
    const directives = await robots.text()
    assert.match(directives, /^User-agent: \*$/m)
    assert.match(directives, /^Allow: \/$/m)
    assert.match(directives, /^Disallow: \/administracion$/m)
    assert.match(directives, /^Disallow: \/api\/$/m)
    assert.doesNotMatch(directives, /<!doctype|<html/i)
    for (const path of ['/.well-known/ard.json', '/.well-known/ai-catalog.json']) {
      for (const method of ['GET', 'HEAD']) {
        const response = await fetch(base + path, { method, headers: { accept: '*/*' } })
        assert.equal(response.status, 404, path)
        assert.doesNotMatch(await response.text(), /<!doctype|id="root"/i)
      }
    }
    assert.equal((await fetch(base + '/api/fauna')).status, 503)
    assert.equal((await fetch(base + '/api/photos', { method: 'PUT' })).status, 404)
    assert.equal((await fetch(base + '/api/documents', { method: 'POST' })).status, 503)
    assert.equal((await fetch(base + '/api/tariffs', { method: 'POST' })).status, 503)
    assert.equal((await fetch(base + '/api/staff')).status, 503)
    assert.equal((await fetch(base + '/api/staff-access', { method: 'POST' })).status, 503)
    assert.equal((await fetch(base + '/api/no-existe')).status, 404)
    const settings = await (await fetch(base + '/api/claims')).json()
    assert.equal(settings.ready, false)
    const source = await (await fetch(base + '/src/shared/supabase.ts')).text()
    assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY/)
  } finally {
    await server?.close()
    keys.forEach((key, i) => { if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i] })
  }
})
