import { animals } from '../../../features/animals/animals.data.ts'
import type { Animal } from '../../../features/animals/animals.data'

const bySlug = new Map(animals.map((a) => [a.slug, a]))
const byName = new Map(animals.flatMap((animal) => [animal.name, animal.slug, ...(animal.aliases ?? [])]
  .map((name) => [normalizeAnimalName(name), animal] as const)))

export function normalizeAnimalName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

export function getAnimalByName(name: string): Animal | undefined {
  return byName.get(normalizeAnimalName(name))
}

export function getAnimalBySlug(slug: string): Animal | undefined {
  return bySlug.get(slug)
}

export function getOtherAnimals(slug: string): Animal[] {
  return animals.filter((a) => a.slug !== slug)
}

export { animals }
export type { Animal }
