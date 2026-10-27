import { randomUUID } from 'node:crypto'
import { faunaClient, requireFaunaAdmin, readBody } from './fauna.mjs'
import { sanitizeWebp } from '../server/photo-image.mjs'

export const config={api:{bodyParser:false}}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  const fail=(status,error)=>res.status(status).json({error})
  if(req.method!=='POST') {res.setHeader('Allow','POST');return fail(405,'Método no permitido.')}
  const db=faunaClient()
  if(!db) return fail(503,'Almacenamiento de fauna no configurado.')
  try {
    await requireFaunaAdmin(db,req)
    const contentType=req.headers['content-type']
    const formats={'image/webp':'webp','audio/mpeg':'mp3','audio/ogg':'ogg','audio/wav':'wav'}
    if(!Object.hasOwn(formats,contentType)) return fail(415,'Usa WebP, MP3, OGG o WAV.')
    let data=await readBody(req,contentType==='image/webp'?307200:3145728)
    if(contentType==='image/webp') {
      try {data=(await sanitizeWebp(data)).data} catch {return fail(400,'Imagen inválida.')}
    } else {
      const valid=contentType==='audio/mpeg'?(data.subarray(0,3).toString()==='ID3'||(data[0]===255&&(data[1]&224)===224))
        :contentType==='audio/ogg'?data.subarray(0,4).toString()==='OggS'
        :data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WAVE'
      if(!valid||data.length<32) return fail(400,'El archivo no corresponde al formato de audio declarado.')
    }
    const path=`${randomUUID()}.${formats[contentType]}`
    const {error}=await db.storage.from('species-media').upload(path,data,{contentType,upsert:false,cacheControl:'31536000'})
    if(error) throw error
    const {data:published}=db.storage.from('species-media').getPublicUrl(path)
    return res.status(201).json({src:published.publicUrl})
  } catch(error) {
    if(error.status) return fail(error.status,error.message)
    console.error('Catalog media failed',error.code??'unknown')
    return fail(500,'No se pudo confirmar la subida. No se ha cambiado la ficha.')
  }
}
