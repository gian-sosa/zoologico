import { animals } from '../../../features/animals/animals.data.ts'
import { MAP_ENCLOSURES } from '../../../features/zoo/map.data.ts'
import type { Catalog } from './catalog.types'

// Importación inicial autorizada: todos disponibles; posiciones originales sin alteración.
export const seedCatalog: Catalog = {
  species: animals.map(profile=>({slug:profile.slug,profile,publication:'published',visitStatus:'available',publicNotice:'',version:0,
    enclosureIds:MAP_ENCLOSURES.filter(e=>e.animalSlugs.includes(profile.slug)).map(e=>`recinto-${e.n}`)})),
  enclosures: MAP_ENCLOSURES.map(e=>({id:`recinto-${e.n}`,n:e.n,name:e.name,position:e.position,status:'open',publicNotice:'',version:0})),
}
