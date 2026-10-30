import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseTariffPrice } from '../src/features/tickets/validation.ts'
import { runBatch } from '../src/shared/batch.ts'
import { getPageMetadata } from '../src/shared/page-metadata.ts'
import { animalImageSrc } from '../src/features/animals/animals.media.ts'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

test('tarifas: vacío, espacios y números inválidos nunca se convierten en GRATIS', () => {
  for (const raw of ['', ' ', '\n', 'abc', 'NaN', 'Infinity', '-1', '1000']) assert.equal(parseTariffPrice(raw), null)
  for (const [raw, value] of [['0', 0], ['0.00', 0], ['6', 6], ['4.5', 4.5], ['999', 999]]) assert.equal(parseTariffPrice(raw), value)
})

test('lotes: deduplican la selección, continúan tras un fallo y no incluyen nuevos elementos', async () => {
  const ids = ['a', 'b', 'a']
  const calls = []
  const result = await runBatch(ids, async id => {
    calls.push(id)
    ids.push('nuevo')
    if (id === 'b') throw new Error('Fallo simulado')
  })
  assert.deepEqual(calls, ['a', 'b'])
  assert.deepEqual(result, { succeeded: ['a'], failed: ['b'] })
  assert.deepEqual(await runBatch([], async () => { throw new Error('No debe ejecutarse') }), { succeeded: [], failed: [] })
})

test('metadatos: cada ruta principal tiene título y descripción propios', () => {
  const paths = ['/', '/entradas', '/explorar', '/blog', '/mesadepartes', '/libro-de-reclamaciones', '/administracion', '/administracion/panel', '/404']
  const metadata = paths.map(getPageMetadata)
  assert.equal(new Set(metadata.map(({ title }) => title)).size, paths.length)
  assert.equal(new Set(metadata.map(({ description }) => description)).size, paths.length)
  assert.deepEqual(getPageMetadata('/entradas/'), getPageMetadata('/entradas'))
  assert.deepEqual(getPageMetadata('/inexistente'), getPageMetadata('/404'))
})

test('imágenes: los recursos personalizados no se alteran', () => {
  assert.equal(animalImageSrc('/mi-especie.webp'), '/mi-especie.webp')
  assert.equal(animalImageSrc('/mi-especie.webp', true), '/mi-especie.webp')
})

test('imágenes optimizadas: WebP válido, miniaturas y originales conservados', async () => {
  for (const name of ['vizcacha', 'alpaca', 'vicuna']) {
    const original = await readFile(new URL(`../public/${name}.png`, import.meta.url))
    for (const thumbnail of [false, true]) {
      const file = await readFile(new URL(`../public${animalImageSrc(`/${name}.png`, thumbnail)}`, import.meta.url))
      const metadata = await sharp(file).metadata()
      assert.equal(metadata.format, 'webp')
      assert.ok(metadata.width <= (thumbnail ? 320 : 1280))
      assert.ok(file.length < original.length / 2)
      assert.equal(metadata.exif, undefined)
    }
  }
})
