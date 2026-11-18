import type { Animal } from './animals.data'

/** Revisión bibliográfica, no certificación de la identidad de los ejemplares del parque. */
export const CONSERVATION_REVIEW_DATE = '2026-11-17'

type RedListCategory = 'LC' | 'NT' | 'VU' | 'EN'
type RedListReview = {
  category: RedListCategory
  taxon: string
  sourceUrl: string
  publishedYear: number
  note?: string
}
type ConservationReview = RedListReview
  | { category: 'domestic'; taxon: string; sourceUrl: string }
  | { category: 'unidentified'; note: string }

function iucn(category: RedListCategory, taxon: string, assessment: string, publishedYear: number, note?: string): RedListReview {
  return { category, taxon, sourceUrl: `https://www.iucnredlist.org/species/${assessment}`, publishedYear, ...(note ? { note } : {}) }
}

const unidentified = { category: 'unidentified', note: 'La ficha no identifica una especie concreta; se requiere el registro del parque. No equivale a las categorías UICN DD o NE.' } as const

/** Evaluaciones globales vigentes en la fecha de consulta; no categorías legales del Perú ni tendencias poblacionales. */
export const conservationReviews: Readonly<Record<string, ConservationReview>> = {
  vizcacha: unidentified,
  alpaca: { category: 'domestic', taxon: 'Vicugna pacos', sourceUrl: 'https://agrovoc.fao.org/browse/agrovoc/en/page/c_304' },
  vicuna: iucn('LC', 'Vicugna vicugna', '22956/145360542', 2018),
  'venado-gris': unidentified,
  'zorro-andino': iucn('LC', 'Lycalopex culpaeus', '6929/85324366', 2016),
  'oso-de-anteojos': iucn('VU', 'Tremarctos ornatus', '22066/123792952', 2017),
  puma: iucn('LC', 'Puma concolor', '18868/97216466', 2015),
  'mono-aullador': unidentified,
  'gato-de-pajonal': unidentified,
  otorongo: iucn('NT', 'Panthera onca', '15953/123791436', 2017),
  'mono-pichico': unidentified,
  margay: iucn('NT', 'Leopardus wiedii', '11511/50654216', 2015),
  'mono-arana': unidentified,
  'machin-negro': unidentified,
  'machin-blanco': unidentified,
  'mono-fraile': unidentified,
  'mono-choro': unidentified,
  capibara: iucn('LC', 'Hydrochoerus hydrochaeris', '10300/22190005', 2016),
  sajino: iucn('LC', 'Pecari tajacu', '41777/10562361', 2011,
    'La UICN usa Pecari tajacu para Dicotyles tajacu. Sinonimia contrastada en https://www.mammaldiversity.org/taxon/1006380/.'),
  pacarana: iucn('LC', 'Dinomys branickii', '6608/22199194', 2017),
  'aguilucho-pecho-negro': iucn('LC', 'Geranoaetus melanoleucus', '22695845/263687168', 2024),
  'buho-americano': unidentified,
  'halcon-peregrino': iucn('LC', 'Falco peregrinus', '45354964/166455186', 2021),
  'china-linda': iucn('LC', 'Phalcoboenus megalopterus', '22696241/263596427', 2024),
  'aguilucho-variable': iucn('LC', 'Geranoaetus polyosoma', '22735520/263733083', 2024),
  'gallinazo-cabeza-roja': iucn('LC', 'Cathartes aura', '22697627/131941613', 2018),
  huallata: iucn('LC', 'Chloephaga melanoptera', '22679972/264999409', 2024,
    'La UICN/BirdLife usa Chloephaga melanoptera para la huallata, también clasificada como Oressochen melanopterus; no se cambia la identificación de la ficha.'),
  'pato-creston': iucn('LC', 'Lophonetta specularioides', '22680130/264979985', 2024),
  yanavico: iucn('LC', 'Plegadis ridgwayi', '22697429/154879094', 2025),
  'pava-carunculada': iucn('EN', 'Crax globulosa', '22678537/221386350', 2023),
  avestruz: iucn('LC', 'Struthio camelus', '45020636/280828427', 2025),
  cernicalo: unidentified,
  'guacamayo-escarlata': iucn('LC', 'Ara macao', '22685563/163778999', 2022),
  'loro-cabeza-roja': unidentified,
  'condor-real': iucn('LC', 'Sarcoramphus papa', '22697645/228983760', 2023),
  guaman: unidentified,
  'aguilucho-garganta-blanca': iucn('LC', 'Buteo albigula', '22695900/131937573', 2018),
  'aguilucho-comun': unidentified,
  'guacamayo-azul-amarillo': iucn('LC', 'Ara ararauna', '22685539/131917270', 2018),
  'guacamayo-rojo-y-verde': iucn('LC', 'Ara chloropterus', '22685566/163776409', 2021),
  'loro-harinoso': iucn('LC', 'Amazona farinosa', '45430572/210109682', 2022),
  'loro-corona-amarilla': iucn('LC', 'Amazona ochrocephala', '22686346/131919991', 2018),
  'loro-cachete-amarillo': iucn('LC', 'Amazona amazonica', '22686350/131920257', 2018),
  'loro-mercenario': iucn('LC', 'Amazona mercenarius', '22686354/264135693', 2024),
  'pavo-real': iucn('LC', 'Pavo cristatus', '22679435/154429562', 2025),
  'guacamayo-militaris': iucn('VU', 'Ara militaris', '22685548/179407584', 2020),
  'faisan-plateado': iucn('LC', 'Lophura nycthemera', '22679220/280964662', 2025),
  'faisan-dorado': iucn('LC', 'Chrysolophus pictus', '22679355/131874282', 2018),
  'pava-chillona': unidentified,
  'loro-frente-roja': unidentified,
  'pavo-real-albino': iucn('LC', 'Pavo cristatus', '22679435/154429562', 2025,
    'Categoría de la especie Pavo cristatus, no de una variedad blanca. No confirma albinismo ni elimina el aviso de identificación de la ficha.'),
  aguilucho: unidentified,
  'loro-cabeza-azul': iucn('LC', 'Pionus menstruus', '45429607/163789519', 2021),
  'loro-andino': unidentified,
  tortugas: unidentified,
  lagartos: unidentified,
  siwa: unidentified,
}

const categories: Record<RedListCategory, { label: string; level: Animal['statusLevel'] }> = {
  LC: { label: 'Preocupación menor', level: 'estable' },
  NT: { label: 'Casi amenazado', level: 'casi-amenazado' },
  VU: { label: 'Vulnerable', level: 'vulnerable' },
  EN: { label: 'En peligro', level: 'peligro' },
}

/** Solo aporta los dos campos de conservación; el CMS sigue siendo la autoridad para las fichas guardadas. */
export function conservationFields(slug: string): Pick<Animal, 'conservationStatus' | 'statusLevel'> {
  const review = conservationReviews[slug]
  if (!review || review.category === 'unidentified') return {
    conservationStatus: `Sin categoría asignada: ${slug === 'tortugas' || slug === 'lagartos' ? 'especies' : 'especie'} por identificar`,
    statusLevel: 'sin-determinar',
  }
  if (review.category === 'domestic') return { conservationStatus: 'Animal domesticado', statusLevel: 'domestico' }
  const { label, level } = categories[review.category]
  return { conservationStatus: `${label} (${review.category} · UICN global)`, statusLevel: level }
}
