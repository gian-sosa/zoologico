import type { SpeciesRecord } from './catalog.types'

export function newSpecies(): SpeciesRecord {
  return {
    slug:'',publication:'draft',visitStatus:'available',publicNotice:'',enclosureIds:[],version:0,
    profile:{slug:'',name:'',scientificName:'',tagline:'',description:'',conservationStatus:'Por confirmar',statusLevel:'sin-determinar',accentHex:'#0d4a2e',accentSoftHex:'#edf1e7',aliases:[],stats:[],habitat:[],diet:[],facts:[],quiz:[],images:[],heroImage:'',soundFile:''},
  }
}
