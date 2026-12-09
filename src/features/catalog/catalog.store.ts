import { useEffect, useSyncExternalStore } from 'react'
import { getSupabase } from '../../shared/supabase'
import { seedCatalog } from './catalog.seed'
import type { Catalog } from './catalog.types'

type Snapshot = { data: Catalog; source: 'loading'|'database'|'seed'|'error'; error: string }
let snapshot: Snapshot = {data:seedCatalog,source:'loading',error:''}
const listeners = new Set<()=>void>()
let inFlight: { promise: Promise<void>; bypassHttp: boolean } | null = null
let revision = 0
let databaseSeen = false
const FRESH_FOR_MS = 60000
// Debe cubrir el s-maxage de GET /api/fauna en el CDN.
const EDGE_MAX_AGE_MS = 60000
let loadedAt: number | null = null
let bypassEdgeUntil: number | null = null
function emit(value: Snapshot) { snapshot=value; listeners.forEach(fn=>fn()) }
const subscribe = (fn:()=>void) => { listeners.add(fn); return ()=>{listeners.delete(fn)} }
const getSnapshot = () => snapshot
export const getCatalogSnapshot = getSnapshot
export const subscribeCatalog = subscribe

export async function catalogRequest(method='GET', body?:unknown, admin=false, force=false):Promise<Catalog> {
  const headers: Record<string,string> = {}
  if (admin) {
    const db=getSupabase()
    if (!db) throw new Error('Falta configurar Supabase.')
    const {data,error}=await db.auth.getSession()
    if(error || !data.session) throw new Error('La sesión expiró. Vuelve a iniciar sesión.')
    headers.Authorization=`Bearer ${data.session.access_token}`
  }
  if(body) headers['Content-Type']='application/json'
  let response: Response
  try {
    const query=admin?'?admin=1':force?`?refresh=${Date.now()}`:''
    response=await fetch(`/api/fauna${query}`,{method,headers,body:body?JSON.stringify(body):undefined,cache:admin||method!=='GET'||force?'no-store':'default',signal:AbortSignal.timeout(method==='GET'?15000:30000)})
  } catch {
    throw new Error(method==='GET'?'No se pudo conectar con el catálogo. Revisa tu conexión e intenta actualizar.':'No se pudo confirmar el guardado. Conserva tus cambios y actualiza el catálogo antes de reintentar.')
  }
  let result
  try {result=await response.json()} catch {
    throw Object.assign(new Error('La API de fauna no devolvió una respuesta válida. Usa npm run dev en local; la vista previa estática no ejecuta las API.'),{code:'CATALOG_API_UNAVAILABLE',status:response.status})
  }
  if(!response.ok) throw Object.assign(new Error(result?.error??'No se pudo consultar el catálogo.'),{code:result?.code,status:response.status})
  if(!result||!Array.isArray(result.species)||!Array.isArray(result.enclosures)) throw new Error('Respuesta de catálogo inválida.')
  return result
}
export function refreshCatalog(force=true):Promise<void> {
  const now=Date.now()
  const bypassHttp=force || (bypassEdgeUntil!==null && now<bypassEdgeUntil)
  if(inFlight && (!bypassHttp || inFlight.bypassHttp)) return inFlight.promise
  if(!force && snapshot.source==='database' && loadedAt!==null && now-loadedAt<FRESH_FOR_MS) return Promise.resolve()
  // Un refresh explícito puede reemplazar una lectura normal; esta no podrá publicar su resultado.
  const current=++revision
  const promise=catalogRequest('GET',undefined,false,bypassHttp).then(data=>{
    if(current===revision) {loadedAt=Date.now();databaseSeen=true;emit({data,source:'database',error:''})}
  }).catch((error:Error & {code?:string})=>{
    if(current!==revision) return
    if(error.code==='CATALOG_NOT_READY' && !databaseSeen) emit({data:seedCatalog,source:'seed',error:''})
    else {loadedAt=null;emit({data:snapshot.source==='loading'?{species:[],enclosures:[]}:snapshot.data,source:'error',error:'No se pudo verificar el catálogo ni la disponibilidad. Intenta actualizar.'})}
  }).finally(()=>{if(current===revision) inFlight=null})
  inFlight={promise,bypassHttp}
  return promise
}
export function useCatalog() {
  const value=useSyncExternalStore(subscribe,getSnapshot)
  useEffect(()=>{void refreshCatalog(false); const onFocus=()=>{void refreshCatalog(false)};window.addEventListener('focus',onFocus)
    const timer=window.setInterval(onFocus,FRESH_FOR_MS)
    return ()=>{window.removeEventListener('focus',onFocus);window.clearInterval(timer)}
  },[])
  return {...value,refresh:refreshCatalog}
}
export async function saveCatalogChange(body:unknown) {
  const data=await catalogRequest('POST',body,true)
  // Nunca colocar borradores/archivados en la caché pública.
  revision++
  inFlight=null
  // Una lectura previa o una copia todavía vigente del CDN no revierte el guardado.
  // La próxima lectura sí revalida, pero sin usar la caché HTTP durante esa ventana.
  bypassEdgeUntil=Date.now()+EDGE_MAX_AGE_MS
  loadedAt=null
  databaseSeen=true
  emit({data:{...data,species:data.species.filter(s=>s.publication==='published')},source:'database',error:''})
  return data
}
