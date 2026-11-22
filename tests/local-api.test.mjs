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
