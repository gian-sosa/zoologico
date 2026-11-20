import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { animals, getAnimal } from '../src/features/animals/animals.data.ts'
import { getAnimalByName, getAnimalBySlug, getOtherAnimals } from '../src/features/animals/animals.service.ts'
import { birdProfiles } from '../src/features/animals/profiles/birds.ts'
import { mammalProfiles } from '../src/features/animals/profiles/mammals.ts'
import { otherProfiles } from '../src/features/animals/profiles/other.ts'
import { createAnimal } from '../src/features/animals/profiles/profile.ts'
import { animalImageSrc } from '../src/features/animals/animals.media.ts'
import { MAP_ENCLOSURES, getEnclosureLabels } from '../src/features/zoo/map.data.ts'
import { MAP_ANIMALS, matchesMapAnimal } from '../src/features/zoo/map-animals.ts'

const newProfiles = [...mammalProfiles, ...birdProfiles, ...otherProfiles]

test('catálogo: conserva las tres fichas originales y añade las 54 faltantes', () => {
  assert.deepEqual(animals.slice(0, 3).map(({ slug }) => slug), ['vizcacha', 'alpaca', 'vicuna'])
  assert.equal(newProfiles.length, 54)
  assert.equal(animals.length, 57)
  assert.equal(new Set(animals.map(({ slug }) => slug)).size, animals.length)
  for (const animal of animals) {
    assert.match(animal.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(getAnimalBySlug(animal.slug), animal)
    assert.equal(getAnimal(animal.slug), animal)
    assert.equal(getAnimalByName(animal.name), animal)
    for (const alias of animal.aliases ?? []) assert.equal(getAnimalByName(alias), animal)
  }
})

test('todas las denominaciones del croquis tienen una ficha', () => {
  for (const enclosure of MAP_ENCLOSURES) {
    const labels = getEnclosureLabels(enclosure.name)
    for (const label of labels) assert.ok(getAnimalByName(label), `Falta ficha para ${label}, recinto ${enclosure.n}`)
    assert.deepEqual(new Set(enclosure.animalSlugs), new Set(labels.map((label) => getAnimalByName(label).slug)))
    assert.notEqual(enclosure.href, '/404')
  }
  assert.deepEqual(new Set(MAP_ANIMALS.map(({ href }) => href)), new Set(animals.map(({ slug }) => `/fauna/${slug}`)))
})

test('recintos compartidos: permiten elegir sin atribuir a todos la primera especie', () => {
  for (const enclosure of MAP_ENCLOSURES) {
    if (enclosure.animalSlugs.length === 1) {
      assert.equal(enclosure.href, `/fauna/${enclosure.animalSlugs[0]}`)
    } else {
      assert.equal(enclosure.href, `/explorar?recinto=${enclosure.n}#fauna`)
      assert.deepEqual(new Set(MAP_ANIMALS.filter((animal) => matchesMapAnimal(animal, String(enclosure.n))).map(({ href }) => href)),
        new Set(enclosure.animalSlugs.map((slug) => `/fauna/${slug}`)))
    }
  }
})

test('tortugas y lagartos tienen fichas distintas; rojo y verde no se divide', () => {
  assert.deepEqual(MAP_ENCLOSURES.find(({ n }) => n === 31).animalSlugs, ['tortugas', 'lagartos'])
  assert.deepEqual(getEnclosureLabels('Guacamayo rojo y verde'), ['Guacamayo rojo y verde'])
  assert.equal(getAnimalByName('Guacamayo rojo y verde').slug, 'guacamayo-rojo-y-verde')
})

test('sin duplicados: margay, especies repetidas y variantes de nombres', () => {
  assert.deepEqual(MAP_ANIMALS.find(({ name }) => name === 'Margay').enclosures.map(({ n }) => n), [17, 18])
  assert.deepEqual(MAP_ANIMALS.find(({ name }) => name === 'Puma').enclosures.map(({ n }) => n), [12, 20])
  assert.deepEqual(MAP_ANIMALS.find(({ name }) => name === 'Guacamayo escarlata').enclosures.map(({ n }) => n), [35, 54])
  for (const [name, slug] of [['  VICUÑA  ', 'vicuna'], ['Alpacas', 'alpaca'], ['Tigrillo margay', 'margay'], ['Gallinazos cabeza roja', 'gallinazo-cabeza-roja']]) {
    assert.equal(getAnimalByName(name).slug, slug)
  }
  assert.ok(matchesMapAnimal(MAP_ANIMALS.find(({ name }) => name === 'Margay'), 'tigrillo'))
})

test('infografías: contenido, cuatro datos clave, tres curiosidades y tres preguntas', () => {
  for (const animal of animals) {
    for (const field of ['name', 'scientificName', 'tagline', 'description', 'conservationStatus']) assert.ok(animal[field].trim(), `${animal.slug}: ${field}`)
    assert.equal(animal.stats.length, 4)
    assert.ok(animal.stats.every(({ label, value }) => label.trim() && value.trim()))
    assert.ok(animal.habitat.length > 0)
    assert.ok(animal.diet.length > 0)
    assert.equal(animal.facts.length, 3)
    assert.equal(animal.quiz.length, 3)
    assert.ok(animal.facts.every(({ title, detail }) => title.trim() && detail.trim()))
    assert.equal(new Set(animal.quiz.map(({ question }) => question)).size, 3)
    for (const question of animal.quiz) {
      assert.equal(question.options.length, 3)
      assert.equal(new Set(question.options).size, 3)
      assert.ok(Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < question.options.length)
      assert.ok(question.explanation.trim())
    }
  }
})

test('cuestionarios: alternar opciones conserva la respuesta y su explicación', () => {
  for (const profile of newProfiles) {
    const animal = getAnimalBySlug(profile.slug)
    profile.learning.forEach(([, explanation, question, correct], index) => {
      assert.equal(animal.quiz[index].question, question)
      assert.equal(animal.quiz[index].options[animal.quiz[index].correctIndex], correct)
      assert.equal(animal.quiz[index].explanation, explanation)
    })
  }
})

test('recursos: todas las imágenes y audios existen y los préstamos están señalados', () => {
  for (const animal of animals) {
    for (const file of [animal.heroImage, animal.soundFile]) {
      assert.ok(file?.startsWith('/'))
      assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), `${animal.slug}: ${file}`)
    }
    const directoryAnimal = MAP_ANIMALS.find(({ href }) => href === `/fauna/${animal.slug}`)
    assert.equal(directoryAnimal.image, animalImageSrc(animal.heroImage, true))
    for (const image of [animalImageSrc(animal.heroImage), directoryAnimal.image]) {
      assert.ok(existsSync(new URL(`../public${image}`, import.meta.url)), image)
    }
  }
  for (const profile of newProfiles) {
    const animal = getAnimalBySlug(profile.slug)
    assert.equal(animal.imageIsPlaceholder, animal.slug !== 'venado-gris')
    assert.equal(animal.soundIsPlaceholder, true)
    assert.match(animal.soundLabel, /provisional/)
  }
})

test('venado gris: imagen WebP en la ficha y miniatura propia en Explorar', () => {
  const animal = getAnimalBySlug('venado-gris')
  assert.equal(animalImageSrc(animal.heroImage), '/animals/venado.webp')
  assert.equal(animalImageSrc(animal.heroImage, true), '/animals/venado-thumb.webp')
  assert.equal(MAP_ANIMALS.find(({ href }) => href === '/fauna/venado-gris').image, '/animals/venado-thumb.webp')
  assert.equal(animal.imageIsPlaceholder, false)
  assert.equal(animal.soundIsPlaceholder, true)
  assert.ok(animal.identificationNote)
  assert.equal(animal.statusLevel, 'sin-determinar')
})

test('reemplazo manual: cada ficha admite recursos propios sin cambiar los demás', () => {
  const animal = createAnimal({ ...newProfiles[0], heroImage: '/propia.webp', soundFile: '/propio.mp3', imageIsPlaceholder: false, soundIsPlaceholder: false,
    conservationStatus: 'Categoría revisada', statusLevel: 'estable' })
  assert.equal(animal.heroImage, '/propia.webp')
  assert.equal(animal.soundFile, '/propio.mp3')
  assert.equal(animal.imageIsPlaceholder, false)
  assert.equal(animal.soundIsPlaceholder, false)
  assert.ok(!animal.soundLabel.includes('provisional'))
  assert.equal(animal.conservationStatus, 'Categoría revisada')
  assert.equal(animal.statusLevel, 'estable')
  assert.equal(getAnimalBySlug(newProfiles[1].slug).imageIsPlaceholder, true)
})

test('identificaciones ambiguas no se inventan; búsquedas desconocidas no crean fichas', () => {
  for (const slug of ['siwa', 'guaman', 'aguilucho', 'loro-andino', 'tortugas', 'lagartos']) {
    assert.ok(getAnimalBySlug(slug).identificationNote)
    assert.equal(getAnimalBySlug(slug).statusLevel, 'sin-determinar')
  }
  assert.ok(getAnimalBySlug('pavo-real-albino').identificationNote)
  assert.equal(getAnimalBySlug('pavo-real-albino').conservationStatus, getAnimalBySlug('pavo-real').conservationStatus)
  assert.equal(getAnimalBySlug('no-existe'), undefined)
  assert.equal(getAnimalByName('no-existe'), undefined)
  assert.equal(getOtherAnimals('puma').length, animals.length - 1)
  assert.ok(getOtherAnimals('puma').every(({ slug }) => slug !== 'puma'))
})
