import { useId, useRef, useState } from 'react'
import { getSupabase } from '../../../shared/supabase.ts'
import { fileToCompressedWebP } from '../../../features/community/image.ts'

export function TextField({label,value,onChange,area=false,wide=false,type='text',required=false,disabled=false,min,max,step}:{label:string;value:string;onChange:(value:string)=>void;area?:boolean;wide?:boolean;type?:string;required?:boolean;disabled?:boolean;min?:number;max?:number;step?:string}) {
  const id=useId()
  return <div className={`fauna-field ${wide?'fauna-field--wide':''}`}><label htmlFor={id}>{label}</label>
    {area?<textarea id={id} value={value} onChange={e=>onChange(e.target.value)} required={required} disabled={disabled}/>:<input id={id} type={type} min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.value)} required={required} disabled={disabled}/>}
  </div>
}
export function ChoiceField({label,value,onChange,options}:{label:string;value:string;onChange:(value:string)=>void;options:Record<string,string>}) {
  const id=useId()
  return <div className="fauna-field"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e=>onChange(e.target.value)}>{Object.entries(options).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></div>
}
export function MediaField({label,value,onChange,audio=false,onBusy}:{label:string;value:string;onChange:(value:string)=>void;audio?:boolean;onBusy:(busy:boolean)=>void}) {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const inFlight=useRef(false)
  const fileInput=useRef<HTMLInputElement>(null)
  const fileName=value?value.split(/[?#]/)[0].split('/').pop()||value:''
  async function upload(file:File) {
    if(inFlight.current)return
    inFlight.current=true
    setError('');setBusy(true);onBusy(true)
    try {
      if(audio&&(!file.size||file.size>3*1024*1024)) throw new Error('El audio debe pesar entre 1 byte y 3 MB.')
      const blob=audio?file:await fileToCompressedWebP(file)
      const db=getSupabase();if(!db)throw new Error('Falta configurar Supabase.')
      const {data,error:authError}=await db.auth.getSession()
      if(authError||!data.session)throw new Error('La sesión expiró.')
      const contentType=audio?(/\.mp3$/i.test(file.name)?'audio/mpeg':/\.ogg$/i.test(file.name)?'audio/ogg':/\.wav$/i.test(file.name)?'audio/wav':'invalid'):'image/webp'
      const response=await fetch('/api/fauna-media',{method:'POST',headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':contentType},body:blob,signal:AbortSignal.timeout(30000)})
      let result
      try {result=await response.json()} catch {throw new Error('La API de archivos no está disponible. El recurso de la ficha no se ha cambiado.')}
      if(!response.ok)throw new Error(result?.error??'No se pudo subir el recurso.')
      if(typeof result?.src!=='string'||!result.src)throw new Error('La subida no devolvió un recurso válido. La ficha no se ha cambiado.')
      onChange(result.src)
    } catch(cause) {setError(cause instanceof TypeError?'No se pudo conectar con el almacenamiento. Conservamos el recurso anterior.':cause instanceof Error?cause.message:'No se pudo subir el recurso.')}
    finally {inFlight.current=false;setBusy(false);onBusy(false)}
  }
  return <div className="fauna-field--wide">
    <div className="fauna-actions"><button type="button" disabled={busy} aria-label={label} onClick={()=>fileInput.current?.click()}>{busy?'Subiendo…':audio?'Subir audio':'Subir imagen'}</button><span className="fauna-hint min-w-0 break-all">{value ? `${audio?'Audio actual':'Imagen actual'}: ${fileName}` : audio?'Sin audio':'Sin imagen'}</span></div>
    <input ref={fileInput} type="file" hidden disabled={busy} aria-label={label} accept={audio?'.mp3,.ogg,.wav':'image/jpeg,image/png,image/webp'} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void upload(file)}}/>
    <p className="fauna-hint mt-2">{audio?'MP3, OGG o WAV · Hasta 3 MB':'JPG, PNG o WebP · Hasta 10 MB'}</p>
    {value && (audio ? <audio key={value} src={value} controls preload="none" aria-label="Previsualizar audio actual" className="mt-3 w-full max-w-md"/> : <img src={value} alt="Vista previa de la imagen actual" className="mt-3 max-h-64 w-auto max-w-full rounded-xl object-contain"/>)}
    {value && <div className="fauna-actions mt-3"><button type="button" disabled={busy} onClick={()=>{if(window.confirm(audio?'¿Estás seguro de que quieres eliminar el audio de esta ficha? El cambio se aplicará al guardar.':'¿Estás seguro de que quieres eliminar la imagen de esta ficha? El cambio se aplicará al guardar.'))onChange('')}}>{audio?'Eliminar audio':'Eliminar imagen'}</button></div>}
    {busy&&<p role="status">Preparando y subiendo recurso…</p>}{error&&<p role="alert" className="fauna-error">{error}</p>}
  </div>
}
