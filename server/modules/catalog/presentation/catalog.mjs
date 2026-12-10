import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'

export function catalogController(resolve) { return async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  const fail=(status,error,code)=>res.status(status).json({error,code})
  if(!['GET','POST'].includes(req.method)) {res.setHeader('Allow','GET, POST');return fail(405,'Método no permitido.')}
  const services=resolve()
  if(!services) return fail(503,'El gestor de fauna todavía no está configurado.','CATALOG_NOT_READY')
  const { catalog, identity } = services
  try {
    const url=new URL(req.url,'https://local.invalid')
    const admin=url.searchParams.get('admin')==='1'
    const actor=(admin||req.method==='POST')?await identity.catalogAdmin(req.headers.authorization):null
    if(req.method==='POST') {
      if(!req.headers['content-type']?.startsWith('application/json')) return fail(415,'Se esperaba JSON.')
      let body
      try {body=JSON.parse((await readBody(req)).toString('utf8'))} catch(error) {if(error.isApplicationFailure)throw error;return fail(400,'JSON inválido.')}
      if(!Number.isSafeInteger(body.version)||body.version<0) return fail(400,'Versión inválida.')
      return res.status(200).json(await catalog.change(body, actor))
    }
    const data=await catalog.read(actor)
    // El GET público siempre usa actor=null: las cookies no personalizan su contenido.
    // Vercel rechaza almacenar respuestas con Vary: Cookie.
    res.setHeader('Vary','Authorization')
    // Vercel puede conservar el pathname público y añadir el selector del rewrite,
    // o entregar el pathname de destino. Solo se admite el selector exacto y único.
    const rewritten=(url.pathname==='/api/fauna' || url.pathname==='/api/index')
      && url.searchParams.size===1 && url.searchParams.get('__route')==='fauna'
    const canonical=(url.pathname==='/api/fauna' && !url.search) || rewritten
    const credentials=req.headers.authorization!==undefined || req.headers.cookie!==undefined
    if(canonical && !admin && actor===null && !credentials) {
      res.setHeader('Cache-Control','public, max-age=0, s-maxage=60')
      res.setHeader('X-Catalog-Cache-Policy','public-60')
    } else {
      // Diagnóstico acotado: solo clasificación, nunca valores de URL o credenciales.
      res.setHeader('X-Catalog-Cache-Policy',credentials || admin ? 'no-store-credentials' : 'no-store-noncanonical')
    }
    return res.status(200).json(data)
  } catch(error) {
    if(error.isApplicationFailure) return fail(failureStatus(error),error.message)
    if(error.status) return fail(error.status,error.message)
    if(['42P01','PGRST202','PGRST205'].includes(error.code)) return fail(503,'Falta aplicar la migración del catálogo de fauna.','CATALOG_NOT_READY')
    if(error.code==='40001') return fail(409,'Otra persona modificó este registro. Actualiza el catálogo antes de guardar; tus campos siguen en el editor.','VERSION_CONFLICT')
    if(error.code==='23505') return fail(409,'Ese número de recinto o URL ya existe.')
    if(error.code==='23503') return fail(409,'El recinto está asociado a especies o alguna asociación ya no existe. Revisa las asignaciones.')
    if(['23514','22023'].includes(error.code)) return fail(400,'El registro no cumple las validaciones del catálogo.')
    console.error('Catalog operation failed',error.code??'unknown')
    return fail(500,'No se pudo confirmar la operación. Actualiza el catálogo antes de reintentar.')
  }
} }
