import type { Animal } from '../../../features/animals/animals.data'
export type VisitState = 'available' | 'unavailable' | 'maintenance' | 'unknown'
export interface SpeciesRecord {
  slug: string
  profile: Animal
  publication: 'published' | 'draft' | 'archived'
  visitStatus: 'available' | 'unavailable' | 'maintenance'
  publicNotice: string
  enclosureIds: string[]
  version: number
}
export interface EnclosureRecord {
  id: string
  n: number
  name: string
  position: readonly [number, number] | null
  status: 'open' | 'maintenance'
  publicNotice: string
  version: number
}
export interface Catalog { species: SpeciesRecord[]; enclosures: EnclosureRecord[] }
