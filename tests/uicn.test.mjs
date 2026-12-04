import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import { DOMESTIC_STATUS, UICN_OPTIONS, uicnCategory, uicnReference } from '../src/features/animals/uicn.ts'

test('UICN: las 57 fichas tienen resultado sin convertir ni inventar categorías', () => {
  const species=seedCatalog.species.map(r=>r.profile)
  assert.equal(species.length,57)
  assert.deepEqual(species.reduce((counts, p)=>{
    if(p.statusLevel==='domestico'){ assert.match(DOMESTIC_STATUS,/No aplica/);counts.domestic++;return counts }
    const category=uicnCategory(p)
    if(category){assert.ok(UICN_OPTIONS[category]);counts.assessed++;return counts}
    const ref=uicnReference(p)
    assert.ok(ref?.taxon && ref?.label,p.slug)
    assert.match(ref.source,/^https:\/\/www\.gbif\.org\/dataset\/19491596-35ae-4a91-9a98-85cf505f1bd3\/taxon\/\d+$/)
    counts.reference++
    return counts
  },{domestic:0,assessed:0,reference:0}),{domestic:1,assessed:34,reference:22})
})
test('UICN: NT y EN conservan su etiqueta y la referencia no se atribuye al ejemplar',()=>{
  const find=slug=>seedCatalog.species.find(r=>r.slug===slug).profile
  for(const slug of ['margay','otorongo'])assert.equal(UICN_OPTIONS[uicnCategory(find(slug))],'Casi Amenazado')
  assert.equal(UICN_OPTIONS[uicnCategory(find('pava-carunculada'))],'En Peligro')
  const p=find('mono-arana')
  assert.equal(uicnReference(p).taxon,'Ateles chamek')
  assert.equal(uicnReference(p).label,'En Peligro')
  assert.equal(uicnReference({...p,scientificName:'Ateles chamek'}),undefined)
  assert.equal(uicnReference({...p,statusLevel:'peligro'}),undefined)
})
