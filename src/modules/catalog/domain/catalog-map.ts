import type { Catalog, EnclosureRecord } from './catalog.types'
import { visitState } from '../../../../shared/fauna.mjs'
import { animalImageSrc } from '../../../features/animals/animals.media'

export function buildCatalogMap(catalog:Catalog,verified=true) {
  const enclosures=catalog.enclosures.map(e=>{
    const species=catalog.species.filter(s=>s.publication==='published'&&s.enclosureIds.includes(e.id))
    return {...e,animalSlugs:species.map(s=>s.slug),href:species.length===1?`/fauna/${species[0].slug}`:`/explorar?recinto=${e.n}#fauna`,
      statusForVisit:!verified?'unknown':e.status==='maintenance'||species.some(s=>s.visitStatus==='maintenance')?'maintenance':species.length&&species.some(s=>s.visitStatus==='available')?'available':'unavailable'}
  })
  const animals=catalog.species.filter(s=>s.publication==='published').map(s=>({
    id:s.slug,name:s.profile.name,image:animalImageSrc(s.profile.heroImage??'',true),aliases:s.profile.aliases??[],href:`/fauna/${s.slug}`,
    enclosures:enclosures.filter(e=>s.enclosureIds.includes(e.id)),visitStatus:visitState(s,catalog.enclosures,verified),publicNotice:s.publicNotice,
  }))
  return {enclosures,animals}
}
export function enclosureNotice(enclosures:EnclosureRecord[]) {
  return enclosures.filter(e=>e.status==='maintenance').map(e=>`Recinto ${e.n}: ${e.publicNotice||'cerrado por mantenimiento'}.`).join(' ')
}
