import { useId, useRef, useState } from 'react'
import { getSupabase } from '../../shared/supabase'
import { fileToCompressedWebP } from '../community/image'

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
  return <div className="fauna-field--wide"><TextField label={label} value={value} onChange={onChange}/>
    <label className="fauna-field mt-3"><span>{audio?'Subir audio MP3, OGG o WAV (hasta 3 MB)':'Subir JPG, PNG o WebP (original hasta 10 MB)'}</span><input type="file" disabled={busy} accept={audio?'.mp3,.ogg,.wav':'image/jpeg,image/png,image/webp'} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void upload(file)}}/></label>
    <p className="fauna-hint">Los recursos del catálogo son públicos. No subas datos personales ni información veterinaria privada.</p>
    {busy&&<p role="status">Preparando y subiendo recurso…</p>}{error&&<p role="alert" className="fauna-error">{error}</p>}
  </div>
}
