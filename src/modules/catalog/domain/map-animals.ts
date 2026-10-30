import { MAP_ENCLOSURES, getEnclosureLabels, normalizeMapSearch } from '../../../features/zoo/map.data.ts'
import { getAnimalByName } from './animals.service.ts'
import { animalImageSrc } from '../../../features/animals/animals.media.ts'
import type { MapEnclosure } from '../../../features/zoo/map.data'

export interface MapAnimal {
  id: string
  name: string
  image: string
  enclosures: MapEnclosure[]
  href: string | null
  aliases: string[]
}

const byName = new Map<string, MapAnimal>()
for (const enclosure of MAP_ENCLOSURES) {
  // Un recinto puede albergar varias especies; una especie puede ocupar varios recintos.
  for (const label of getEnclosureLabels(enclosure.name)) {
    const profile = getAnimalByName(label)
    const name = profile?.name ?? label
    const id = normalizeMapSearch(name)
    const existing = byName.get(id)
    if (existing) {
      if (!existing.enclosures.some(({ n }) => n === enclosure.n)) existing.enclosures.push(enclosure)
    } else {
      byName.set(id, {
        id, name, enclosures: [enclosure],
        href: profile ? `/fauna/${profile.slug}` : null,
        image: animalImageSrc(profile?.heroImage ?? '/vizcacha.png', true),
        aliases: profile?.aliases ?? [],
      })
    }
  }
}

export const MAP_ANIMALS = [...byName.values()]

export function matchesMapAnimal(animal: MapAnimal, query: string): boolean {
  const normalized = normalizeMapSearch(query)
  return normalizeMapSearch(animal.name).includes(normalized)
    || animal.aliases.some((alias) => normalizeMapSearch(alias).includes(normalized))
    || animal.enclosures.some(({ n }) => String(n) === normalized)
}
