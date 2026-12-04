import type { Animal } from './animals.data'
import { UICN_REFERENCES } from './uicn.references.ts'

export const UICN_OPTIONS: Record<string, string> = {
  'peligro-critico': 'En Peligro Crítico',
  peligro: 'En Peligro',
  vulnerable: 'Vulnerable',
  'casi-amenazado': 'Casi Amenazado',
  estable: 'Preocupación Menor',
}

/** No convierte categorías antiguas en otras de distinta gravedad. */
export function uicnCategory(animal: Pick<Animal, 'statusLevel' | 'conservationStatus'>): string {
  if (animal.statusLevel === 'peligro-critico') return 'peligro-critico'
  if (/\bCR\b|peligro cr[ií]tico/i.test(animal.conservationStatus)) return 'peligro-critico'
  return Object.hasOwn(UICN_OPTIONS, animal.statusLevel) ? animal.statusLevel : ''
}

export const DOMESTIC_STATUS = 'No aplica (animal domesticado)'

/** La referencia desaparece al identificarse la especie o registrarse su categoría propia. */
export function uicnReference(animal: Pick<Animal, 'slug' | 'scientificName' | 'statusLevel'>) {
  if (animal.statusLevel !== 'sin-determinar' || !Object.hasOwn(UICN_REFERENCES, animal.slug)) return undefined
  const reference = UICN_REFERENCES[animal.slug]
  if (reference.originalName !== animal.scientificName.trim()) return undefined
  return { ...reference, label: UICN_OPTIONS[reference.category] }
}
