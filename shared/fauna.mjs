import countries from './countries.json' with { type: 'json' }
import regions from './peru.json' with { type: 'json' }

export const VISIT_STATES = { available: 'Disponible para la visita', unavailable: 'Especie en cuarentena', maintenance: 'Recinto en mantenimiento', unknown: 'Disponibilidad sin verificar' }
export const PUBLICATIONS = ['published', 'draft', 'archived']
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function text(value, label, max = 500, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`Revisa ${label} (máximo ${max} caracteres).`)
  return value.trim()
}
export function mediaSource(value = '', kind = 'image') {
  if (!value) return ''
  const source = text(value, 'la ruta del recurso', 1000)
  const extension = kind === 'image' ? /\.(webp|png|jpe?g)$/i : /\.(mp3|ogg|wav)$/i
  if (!extension.test(source)) throw new Error('Formato de recurso no permitido.')
  if (/^\/(?!\/)[a-zA-Z0-9/_.-]+$/.test(source) && !source.split('/').includes('..')) return source
  const url = new URL(source)
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co') || !/^\/storage\/v1\/object\/public\/species-media\/[a-f0-9-]+\.(webp|mp3|ogg|wav)$/.test(url.pathname) || url.search || url.hash || url.username || url.password) throw new Error('Usa un archivo local o un recurso subido al catálogo.')
  return source
}
function list(value, label, max, transform) {
  if (!Array.isArray(value) || value.length > max) throw new Error(`Revisa ${label} (hasta ${max} elementos).`)
  return value.map(transform)
}
function secureLink(value, label) {
  const link = text(value ?? '', label, 1000)
  if (!link) return ''
  const url = URL.canParse(link) ? new URL(link) : null
  if (url?.protocol !== 'https:' || url.username || url.password) throw new Error(`Usa un enlace HTTPS sin credenciales para ${label}.`)
  return url.href
}
function validateDistribution(input) {
  if (input === null) return null
  function codes(items, allowed, label) {
    const clean = list(items, label, Object.keys(allowed).length, item => {
      if (typeof item !== 'string' || !Object.hasOwn(allowed, item)) throw new Error(`Revisa ${label} del mapa.`)
      return item
    })
    if (new Set(clean).size !== clean.length) throw new Error(`Hay duplicados en ${label}.`)
    return clean
  }
  const result = {
    countries: codes(input.countries, countries, 'los países'),
    regions: codes(input.regions, regions, 'los departamentos'),
    description: text(input.description ?? '', 'la descripción geográfica', 1200),
    sourceUrl: secureLink(input.sourceUrl, 'la distribución geográfica'),
  }
  if (!result.countries.length) throw new Error('Elige al menos un país o quita el mapa de distribución.')
  if (!result.sourceUrl) throw new Error('Indica la fuente de la distribución geográfica.')
  if (result.regions.length && !result.countries.includes('PE')) throw new Error('Selecciona Perú para indicar departamentos.')
  for (const key of ['altitudeMin', 'altitudeMax']) {
    if (input[key] === undefined) continue
    if (!Number.isInteger(input[key]) || input[key] < -500 || input[key] > 9000) throw new Error('Revisa la altitud en metros.')
    result[key] = input[key]
  }
  if (result.altitudeMin > result.altitudeMax) throw new Error('La altitud mínima no puede superar la máxima.')
  if (result.regions.length && input.regionalSourceUrl) result.regionalSourceUrl = secureLink(input.regionalSourceUrl, 'los departamentos')
  if ((result.altitudeMin != null || result.altitudeMax != null) && input.altitudeSourceUrl) result.altitudeSourceUrl = secureLink(input.altitudeSourceUrl, 'la altitud')
  return result
}
export function validateSpecies(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Ficha inválida.')
  const slug = text(raw.slug, 'la URL', 100, true)
  if (!slugPattern.test(slug)) throw new Error('La URL solo admite letras minúsculas, números y guiones.')
  if (!PUBLICATIONS.includes(raw.publication) || !['available', 'unavailable', 'maintenance'].includes(raw.visitStatus)) throw new Error('Estado inválido.')
  const profile = raw.profile
  if (!profile || profile.slug !== slug) throw new Error('La URL y la ficha no coinciden.')
  const result = { slug }
  for (const [key, max, required] of [['name',150,true],['scientificName',200,false],['tagline',300,false],['description',8000,true],['conservationStatus',250,false],['identificationNote',1500,false],['soundLabel',200,false],['imageAlt',300,false]]) result[key] = text(profile[key] ?? '', key, max, required)
  if (!['estable','casi-amenazado','vulnerable','peligro','peligro-critico','sin-determinar','domestico'].includes(profile.statusLevel)) throw new Error('Clasificación UICN inválida.')
  result.statusLevel = profile.statusLevel
  if (profile.distribution !== undefined) result.distribution = validateDistribution(profile.distribution)
  for (const key of ['accentHex','accentSoftHex']) {
    if (!/^#[a-f0-9]{6}$/i.test(profile[key])) throw new Error('Color inválido.')
    result[key] = profile[key]
  }
  result.aliases = list(profile.aliases ?? [],'los nombres alternativos',30,v=>text(v,'el alias',150,true))
  for (const key of ['habitat','diet']) result[key] = list(profile[key],key,20,v=>text(v,key,500,true))
  result.stats = list(profile.stats,'los datos clave',12,v=>({label:text(v.label,'la etiqueta',100,true),value:text(v.value,'el dato',300,true)}))
  result.facts = list(profile.facts,'las curiosidades',20,v=>({title:text(v.title,'el título',200,true),detail:text(v.detail,'la explicación',2500,true)}))
  result.quiz = list(profile.quiz,'el cuestionario',30,v=>{
    const options = list(v.options,'las respuestas',6,o=>text(o,'la respuesta',500,true))
    if (options.length < 2 || new Set(options).size !== options.length || !Number.isInteger(v.correctIndex) || v.correctIndex < 0 || v.correctIndex >= options.length) throw new Error('Cada pregunta necesita al menos dos opciones distintas y una respuesta correcta.')
    return {question:text(v.question,'la pregunta',500,true),options,correctIndex:v.correctIndex,explanation:text(v.explanation,'la explicación',2000,true)}
  })
  result.heroImage = mediaSource(profile.heroImage)
  for (const [key, value] of [
    ['imageCredit', text(profile.imageCredit ?? '', 'el crédito de la foto', 500)],
    ['imageSourceUrl', secureLink(profile.imageSourceUrl, 'la foto original')],
    ['imageLicenseUrl', secureLink(profile.imageLicenseUrl, 'la licencia de la foto')],
  ]) if (value) result[key] = value
  result.soundFile = mediaSource(profile.soundFile,'audio')
  for (const key of ['imageIsPlaceholder','soundIsPlaceholder']) result[key] = profile[key] === true
  result.images = list(profile.images ?? [],'la galería',12,v=>{
    const src=mediaSource(v.src)
    if(!src)throw new Error('Cada imagen de galería necesita un archivo.')
    return {src,alt:text(v.alt,'el texto alternativo',300,true),caption:text(v.caption??'','el pie de foto',500)}
  })
  if (raw.publication === 'published' && (!result.heroImage || !result.quiz.length)) throw new Error('Una ficha publicada necesita imagen principal y al menos una pregunta.')
  const enclosureIds = list(raw.enclosureIds,'los recintos',100,v=>text(v,'el recinto',100,true))
  if (enclosureIds.some(v=>!slugPattern.test(v)) || new Set(enclosureIds).size !== enclosureIds.length) throw new Error('Recintos inválidos o repetidos.')
  return {slug,profile:result,publication:raw.publication,visitStatus:raw.visitStatus,publicNotice:text(raw.publicNotice??'','el aviso público',1000),enclosureIds}
}
export function validateEnclosure(raw) {
  if (!raw || typeof raw.id!=='string' || !slugPattern.test(raw.id) || raw.id.length>100 || !Number.isInteger(raw.n) || raw.n<1 || raw.n>999) throw new Error('Identificador o número de recinto inválido.')
  if (!['open','maintenance'].includes(raw.status)) throw new Error('Estado del recinto inválido.')
  let position = null
  if (raw.position !== null) {
    if (!Array.isArray(raw.position) || raw.position.length!==2 || raw.position.some((v,i)=>!Number.isFinite(v)||v<0||v>[1920,1080][i])) throw new Error('Coordenadas fuera del mapa (1920 × 1080).')
    position = [...raw.position]
  }
  return {id:raw.id,n:raw.n,name:text(raw.name,'el nombre del recinto',200,true),position,status:raw.status,publicNotice:text(raw.publicNotice??'','el aviso público',1000)}
}
export function visitState(species, enclosures, verified = true) {
  if (!verified) return 'unknown'
  if (species.visitStatus === 'maintenance') return 'maintenance'
  const assigned = enclosures.filter(e=>species.enclosureIds.includes(e.id))
  if (assigned.length && assigned.every(e=>e.status==='maintenance')) return 'maintenance'
  if (species.visitStatus==='unavailable' || !assigned.length) return 'unavailable'
  return 'available'
}
