import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import { MAP_ENCLOSURES } from '../src/features/zoo/map.data.ts'
import { validateSpecies,validateEnclosure,visitState,mediaSource } from '../shared/fauna.mjs'

test('CMS: las 57 fichas y los 57 recintos se importan válidos y disponibles sin mover coordenadas',()=>{
  assert.equal(seedCatalog.species.length,57)
  assert.equal(seedCatalog.enclosures.length,57)
  for(const record of seedCatalog.species){assert.ok(validateSpecies(record));assert.equal(visitState(record,seedCatalog.enclosures),'available')}
  for(const record of seedCatalog.enclosures){assert.ok(validateEnclosure(record));assert.deepEqual(record.position,MAP_ENCLOSURES.find(e=>e.n===record.n).position)}
  assert.equal(seedCatalog.enclosures.find(e=>e.n===60).position,null)
})
test('CMS: rojo por recinto cerrado, ámbar por ausencia y verde si queda otro recinto disponible',()=>{
  const species={enclosureIds:['one','two'],visitStatus:'available'}
  const enclosures=[{id:'one',status:'maintenance'},{id:'two',status:'open'}]
  assert.equal(visitState(species,enclosures),'available')
  assert.equal(visitState({...species,visitStatus:'unavailable'},enclosures),'unavailable')
  assert.equal(visitState(species,enclosures.map(e=>({...e,status:'maintenance'}))),'maintenance')
  assert.equal(visitState(species,enclosures,false),'unknown')
  assert.equal(visitState({...species,enclosureIds:[]},enclosures),'unavailable')
})
test('CMS: valida cuestionario, publicaciones, referencias, posiciones y recursos',()=>{
  const good=structuredClone(seedCatalog.species[0])
  assert.throws(()=>validateSpecies({...good,publication:'anything'}))
  assert.throws(()=>validateSpecies({...good,enclosureIds:['x','x']}))
  for(const wrong of [-1,9,1.5])assert.throws(()=>validateSpecies({...good,profile:{...good.profile,quiz:[{question:'Pregunta',options:['Una','Otra'],correctIndex:wrong,explanation:'Explicación'}]}}))
  assert.throws(()=>validateSpecies({...good,profile:{...good.profile,quiz:[]}}))
  assert.throws(()=>validateSpecies({...good,profile:{...good.profile,images:[{src:'',alt:'Algo'}]}}))
  assert.throws(()=>validateEnclosure({...seedCatalog.enclosures[0],position:[1921,10]}))
  assert.throws(()=>validateEnclosure({...seedCatalog.enclosures[0],n:0}))
  for(const src of ['javascript:alert(1)','//bad.invalid/file.png','/../secret.png','https://tracker.invalid/pixel.png','/script.svg'])assert.throws(()=>mediaSource(src))
  assert.equal(mediaSource('/animals/vizcacha.webp'),'/animals/vizcacha.webp')
})

test('CMS: una foto propia conserva la atribución, se puede mostrar y no cambia el audio',()=>{
  const record=structuredClone(seedCatalog.species.find(({slug})=>slug==='halcon-peregrino'))
  const source='https://commons.wikimedia.org/wiki/File:Falco_peregrinus.jpg'
  const license='https://creativecommons.org/publicdomain/mark/1.0/'
  const profile={...record.profile,heroImage:'/animals/halcon.webp',imageIsPlaceholder:false,imageCredit:'USFWS',imageSourceUrl:source,imageLicenseUrl:license}
  const saved=validateSpecies({...record,profile}).profile
  assert.equal(saved.imageIsPlaceholder,false)
  assert.equal(saved.imageCredit,'USFWS')
  assert.equal(saved.imageSourceUrl,source)
  assert.equal(saved.imageLicenseUrl,license)
  assert.equal(saved.soundFile,record.profile.soundFile)
  assert.equal(saved.soundIsPlaceholder,record.profile.soundIsPlaceholder)
  assert.throws(()=>validateSpecies({...record,profile:{...profile,imageSourceUrl:'javascript:alert(1)'}}),/HTTPS/)
})
