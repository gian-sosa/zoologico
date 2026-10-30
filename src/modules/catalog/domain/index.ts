/** Contratos, datos y reglas puras de fauna y recintos. */
export type { Catalog, SpeciesRecord, EnclosureRecord, VisitState } from './catalog.types'
export { buildCatalogMap, enclosureNotice } from './catalog-map'
export { seedCatalog } from './catalog.seed'
export { newSpecies } from './catalog.defaults'
export { MAP_TRAILS, trailsMarkup } from './map-trails'
export { matchesMapAnimal } from './map-animals'
export type { MapAnimal } from './map-animals'
export { getAnimalBySlug, getAnimalByName, getOtherAnimals } from './animals.service'
