import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importTs } from './helpers/import-ts.mjs'

const fixture = new URL('./fixtures/import-ts.fixture.ts', import.meta.url)
const pathMock = value => 'data:text/javascript,' + encodeURIComponent(`export const basename = () => ${JSON.stringify(value)}`)

test('cobertura: el helper conserva la URL del archivo TS y resuelve imports relativos', async () => {
  const module = await importTs(fixture)
  const url = new URL(module.moduleUrl)
  assert.equal(url.protocol, 'file:')
  assert.equal(url.pathname, fixture.pathname)
  assert.equal(module.filename, 'nombre.webp')
  assert.deepEqual(await module.batch(['uno', 'uno', 'dos']), { succeeded: ['uno', 'dos'], failed: [] })
})

test('cobertura: dobles aislados por configuración, caché estable y sin alterar otros imports', async () => {
  const first = await importTs(fixture, { 'node:path': pathMock('primero') })
  const second = await importTs(fixture, { 'node:path': pathMock('segundo') })
  assert.equal(first.filename, 'primero')
  assert.equal(second.filename, 'segundo')
  assert.notEqual(first, second)
  assert.equal(await importTs(fixture, { 'node:path': pathMock('primero') }), first)
  assert.equal((await import('node:path')).basename('/fixture/original.webp'), 'original.webp')
})
