import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'
import { mediaFormats } from '../domain/media.mjs'

export function mediaController(resolve) { return async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  const fail=(status,error)=>res.status(status).json({error})
  if(req.method!=='POST') {res.setHeader('Allow','POST');return fail(405,'Método no permitido.')}
  const services=resolve()
  if(!services) return fail(503,'Almacenamiento de fauna no configurado.')
  try {
    await services.identity.catalogAdmin(req.headers.authorization)
    const contentType=req.headers['content-type']
    if(!Object.hasOwn(mediaFormats,contentType)) return fail(415,'Usa WebP, MP3, OGG o WAV.')
    const data=await readBody(req,contentType==='image/webp'?307200:3145728)
    return res.status(201).json({src:await services.catalog.upload(data,contentType)})
  } catch(error) {
    if(error.isApplicationFailure) return fail(failureStatus(error),error.message)
    if(error.status) return fail(error.status,error.message)
    console.error('Catalog media failed',error.code??'unknown')
    return fail(500,'No se pudo confirmar la subida. No se ha cambiado la ficha.')
  }
} }
