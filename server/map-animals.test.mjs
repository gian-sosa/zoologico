import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { MAP_ANIMALS, matchesMapAnimal } from '../src/features/zoo/map-animals.ts'
import { MAP_ENCLOSURES } from '../src/features/zoo/map.data.ts'
import { animals } from '../src/features/animals/animals.data.ts'

test('Lista cada nombre una vez, agrupando los recintos repetidos', () => {
  assert.equal(new Set(MAP_ANIMALS.map(({ id }) => id)).size, MAP_ANIMALS.length)
  assert.deepEqual(MAP_ANIMALS.find(({ id }) => id === 'puma').enclosures.map(({ n }) => n), [12, 20])
  assert.deepEqual(MAP_ANIMALS.find(({ id }) => id === 'mono aullador').enclosures.map(({ n }) => n), [13, 19, 21])
  assert.deepEqual(MAP_ANIMALS.find(({ id }) => id === 'margay').enclosures.map(({ n }) => n), [17, 18])
})

test('Separa los animales que comparten recinto sin perder números', () => {
  for (const enclosure of MAP_ENCLOSURES) assert.ok(MAP_ANIMALS.some(({ enclosures }) => enclosures.some(({ n }) => n === enclosure.n)))
  for (const id of ['machin blanco', 'machin negro']) {
    assert.deepEqual(MAP_ANIMALS.find((animal) => animal.id === id).enclosures.map(({ n }) => n), [22, 26, 27, 40])
  }
})

test('Busca sin tildes y por número exacto, no por fragmentos de números', () => {
  assert.equal(MAP_ANIMALS.filter((animal) => matchesMapAnimal(animal, ' Vicuña ')).length, 1)
  assert.equal(MAP_ANIMALS.filter((animal) => matchesMapAnimal(animal, '1')).length, 1)
  assert.equal(MAP_ANIMALS.filter((animal) => matchesMapAnimal(animal, '22')).length, 2)
  assert.equal(MAP_ANIMALS.filter((animal) => matchesMapAnimal(animal, 'inexistente')).length, 0)
})

test('Solo las fichas disponibles tienen enlace; ninguna tarjeta envía a 404', () => {
  assert.deepEqual(new Set(MAP_ANIMALS.map(({ href }) => href)), new Set(animals.map(({ slug }) => `/fauna/${slug}`)))
  assert.ok(MAP_ANIMALS.every(({ href }) => href !== '/404'))
  assert.equal(MAP_ANIMALS.find(({ id }) => id === 'loro cabeza azul').enclosures[0].position, null)
})

test('Todas las miniaturas provisionales existen', async () => {
  for (const image of new Set(MAP_ANIMALS.map(({ image }) => image))) await access(new URL(`../public${image}`, import.meta.url))
})
