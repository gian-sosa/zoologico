import type { Animal } from './animals.data'

export const UICN_OPTIONS: Record<string, string> = {
  'peligro-critico': 'En Peligro Crítico',
  vulnerable: 'Vulnerable',
  estable: 'Preocupación Menor',
}

/** No convierte categorías antiguas en otras de distinta gravedad. */
export function uicnCategory(animal: Pick<Animal, 'statusLevel' | 'conservationStatus'>): string {
  if (animal.statusLevel === 'peligro-critico') return 'peligro-critico'
  if (/\bCR\b|peligro cr[ií]tico/i.test(animal.conservationStatus)) return 'peligro-critico'
  return Object.hasOwn(UICN_OPTIONS, animal.statusLevel) ? animal.statusLevel : ''
}
