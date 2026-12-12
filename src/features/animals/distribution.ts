import type { Animal, Distribution } from './animals.data.ts'
import { uicnReference } from './uicn.ts'
import ranges from './distribution.json' with { type: 'json' }
import countries from '../../../shared/countries.json' with { type: 'json' }
import peru from '../../../shared/peru.json' with { type: 'json' }

export const territories: Record<'countries' | 'regions', Record<string, string>> = { countries, regions: peru }
export type Layer = keyof typeof territories

type Range = Omit<Distribution, 'sourceUrl' | 'regionalSourceUrl'> & { key: number }

/** Las ediciones del CMS (incluso la desactivación explícita) prevalecen sobre el atlas. */
export function distributionFor(animal: Animal): Distribution | null {
  if (animal.distribution !== undefined) return animal.distribution
  const taxon = uicnReference(animal)?.taxon ?? animal.scientificName.split(' · ')[0].trim()
  if (!Object.hasOwn(ranges, taxon)) return null
  const { key, ...data } = (ranges as Record<string, Range>)[taxon]
  const sourceUrl = `https://www.gbif.org/occurrence/search?taxon_key=${key}&basis_of_record=HUMAN_OBSERVATION&occurrence_status=PRESENT&has_coordinate=true&has_geospatial_issue=false`
  return {
    ...data, sourceUrl,
    ...(data.regions.length ? { regionalSourceUrl: `${sourceUrl}&country=PE` } : {}),
    ...(data.altitudeMin != null && !data.altitudeSourceUrl ? { altitudeSourceUrl: `https://animaldiversity.org/accounts/${taxon.replace(' ', '_')}/` } : {}),
  }
}
