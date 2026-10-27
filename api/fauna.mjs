import { createClient } from '@supabase/supabase-js'
import { validateSpecies, validateEnclosure } from '../shared/fauna.mjs'

export const config={api:{bodyParser:false}}
export function faunaClient() {
  if(!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null
  return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
}
export async function requireFaunaAdmin(db,req) {
  const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if(!token) throw Object.assign(new Error('Necesitas iniciar sesión.'),{status:401})
  const {data:{user},error}=await db.auth.getUser(token)
  if(error||!user) throw Object.assign(new Error('La sesión expiró.'),{status:401})
  const domain=(process.env.VITE_ADMIN_EMAIL_DOMAIN??'unsch.edu.pe').trim().toLowerCase()
  if(user.is_anonymous || !user.email?.toLowerCase().endsWith(`@${domain}`)) throw Object.assign(new Error('Acción exclusiva para administradores autorizados.'),{status:403})
  const {data:member,error:membershipError}=await db.from('photo_admins').select('user_id').eq('user_id',user.id).maybeSingle()
  if(membershipError||!member) throw Object.assign(new Error('Acción exclusiva para administradores autorizados.'),{status:403})
  return user.id
}
export async function readBody(req,max=100000) {
  const chunks=[];let size=0
  for await(const chunk of req) {size+=chunk.length;if(size>max) throw Object.assign(new Error('La solicitud supera el tamaño permitido.'),{status:413});chunks.push(Buffer.from(chunk))}
  return Buffer.concat(chunks)
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  const fail=(status,error,code)=>res.status(status).json({error,code})
  if(!['GET','POST'].includes(req.method)) {res.setHeader('Allow','GET, POST');return fail(405,'Método no permitido.')}
  const db=faunaClient()
  if(!db) return fail(503,'El gestor de fauna todavía no está configurado.','CATALOG_NOT_READY')
  try {
    const admin=new URL(req.url,'https://local.invalid').searchParams.get('admin')==='1'
    const actor=(admin||req.method==='POST')?await requireFaunaAdmin(db,req):null
    if(req.method==='POST') {
      if(!req.headers['content-type']?.startsWith('application/json')) return fail(415,'Se esperaba JSON.')
      let body
      try {body=JSON.parse((await readBody(req)).toString('utf8'))} catch(error) {if(error.status)throw error;return fail(400,'JSON inválido.')}
      if(!Number.isSafeInteger(body.version)||body.version<0) return fail(400,'Versión inválida.')
      let record
      try {
        if(body.action==='species-save') record=validateSpecies(body.record)
        else if(body.action==='enclosure-save') record=validateEnclosure(body.record)
        else if(body.action==='species-delete'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.record?.slug)) record={slug:body.record.slug}
        else if(body.action==='enclosure-delete'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.record?.id)) record={id:body.record.id}
        else return fail(400,'Acción inválida.')
      } catch(error) {return fail(400,error.message)}
      const {error}=await db.rpc('zoo_catalog_change',{p_action:body.action,p_record:record,p_expected:body.version,p_actor:actor})
      if(error) throw error
    }
    const {data,error}=await db.rpc('zoo_catalog_read',{p_admin:!!actor})
    if(error) throw error
    return res.status(200).json(data)
  } catch(error) {
    if(error.status) return fail(error.status,error.message)
    if(['42P01','PGRST202','PGRST205'].includes(error.code)) return fail(503,'Falta aplicar la migración del catálogo de fauna.','CATALOG_NOT_READY')
    if(error.code==='40001') return fail(409,'Otra persona modificó este registro. Actualiza el catálogo antes de guardar; tus campos siguen en el editor.','VERSION_CONFLICT')
    if(error.code==='23505') return fail(409,'Ese número de recinto o URL ya existe.')
    if(error.code==='23503') return fail(409,'El recinto está asociado a especies o alguna asociación ya no existe. Revisa las asignaciones.')
    if(['23514','22023'].includes(error.code)) return fail(400,'El registro no cumple las validaciones del catálogo.')
    console.error('Catalog operation failed',error.code??'unknown')
    return fail(500,'No se pudo confirmar la operación. Actualiza el catálogo antes de reintentar.')
  }
}
