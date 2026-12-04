import { useCallback, useEffect, useRef, useState } from 'react'
import type { Animal } from '../../../features/animals/animals.data.ts'
import type { EnclosureRecord, SpeciesRecord } from '../domain/index'
import { ChoiceField, MediaField, TextField } from './FaunaFields'
import { validateSpecies } from '../../../../shared/fauna.mjs'
import SpeciesPreview from './SpeciesPreview'
import { DOMESTIC_STATUS, UICN_OPTIONS, uicnCategory, uicnReference } from '../../../features/animals/uicn'

export default function SpeciesEditor({initial,enclosures,ready,onSave,onCancel,onEditing}:{initial:SpeciesRecord;enclosures:EnclosureRecord[];ready:boolean;onSave:(record:SpeciesRecord)=>Promise<void>;onCancel:()=>void;onEditing:(dirty:boolean)=>void}) {
  const [record,setRecord]=useState<SpeciesRecord>(()=>structuredClone(initial))
  const [busy,setBusy]=useState(false)
  const [uploads,setUploads]=useState(0)
  const uploading=uploads>0
  const reportUpload=useCallback((active:boolean)=>setUploads(count=>Math.max(0,count+(active?1:-1))),[])
  const [error,setError]=useState('')
  const [preview,setPreview]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  const errorRef=useRef<HTMLParagraphElement>(null)
  const saving=useRef(false)
  useEffect(()=>{heading.current?.focus()},[])
  useEffect(()=>{if(error)errorRef.current?.focus()},[error])
  const dirty=JSON.stringify(record)!==JSON.stringify(initial)
  useEffect(()=>{onEditing(dirty||busy||uploading);return()=>onEditing(false)},[dirty,busy,uploading,onEditing])
  useEffect(()=>{if(!dirty)return;const handler=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler)},[dirty])
  const profile=record.profile
  const reference=uicnReference(profile)
  function patchProfile<K extends keyof Animal>(key:K,value:Animal[K]) {setRecord(r=>({...r,profile:{...r.profile,[key]:value}}))}
  const hasOwnPhoto=Boolean(profile.heroImage && (profile.slug==='vizcacha' || profile.heroImage!=='/vizcacha.png'))
  function changeHeroImage(heroImage:string) {
    setRecord(r=>({...r,profile:{...r.profile,heroImage,imageIsPlaceholder:!heroImage,imageAlt:'',imageCredit:'',imageSourceUrl:'',imageLicenseUrl:''}}))
  }
  function changeList(key:'aliases'|'habitat'|'diet',value:string) {patchProfile(key,value?value.split('\n'):[])}
  async function save(event:React.FormEvent) {
    event.preventDefault();if(saving.current||uploading)return
    setError('')
    try {validateSpecies(record)}catch(cause){setError((cause as Error).message);return}
    saving.current=true;setBusy(true)
    try {await onSave(record)}catch(cause){setError((cause as Error).message)}finally{saving.current=false;setBusy(false)}
  }
  function cancel(){if(!dirty||window.confirm('¿Descartar los cambios no guardados de esta ficha?'))onCancel()}
  return <form onSubmit={save} className="fauna-form" aria-label="Editor de ficha">
    <h3 ref={heading} tabIndex={-1} className="fauna-editor-heading font-heading text-2xl font-semibold">{!ready?'Ficha de referencia':initial.version?'Editar ficha':'Nueva ficha'}</h3>
    <div className="fauna-editor-bar fauna-actions">
      <button type="submit" disabled={busy||uploading||!ready}>{busy?'Guardando ficha…':'Guardar ficha'}</button>
      <button type="button" disabled={busy||uploading} onClick={()=>setPreview(true)}>Previsualizar ficha</button>
      <button type="button" disabled={busy||uploading} onClick={cancel}>Cancelar edición</button>
      <span className="fauna-hint" role="status">{uploading?'Subiendo recurso…':dirty?'Cambios sin guardar':'Sin cambios pendientes'}</span>
    </div>
    {!ready&&<p role="status" className="fauna-hint">Vista de referencia: falta habilitar la base de datos. No se guardarán cambios.</p>}
    {error&&<p ref={errorRef} tabIndex={-1} role="alert" className="fauna-error">{error}</p>}
    <fieldset disabled={busy||uploading||!ready}><legend>Identificación y publicación</legend><div className="fauna-fields">
      <TextField label="Nombre común" required value={profile.name} onChange={v=>patchProfile('name',v)}/>
      <TextField label="Nombre científico" value={profile.scientificName} onChange={v=>patchProfile('scientificName',v)}/>
      <TextField label="URL de la ficha (no cambia después de crearla)" value={record.slug} disabled={initial.version>0} required onChange={v=>setRecord(r=>({...r,slug:v,profile:{...r.profile,slug:v}}))}/>
      <ChoiceField label="Publicación" value={record.publication} onChange={v=>setRecord(r=>({...r,publication:v as SpeciesRecord['publication']}))} options={{draft:'Borrador',published:'Publicada',archived:'Archivada'}}/>
      <TextField label="Frase de presentación" wide value={profile.tagline} onChange={v=>patchProfile('tagline',v)}/>
      <TextField label="Descripción" required area wide value={profile.description} onChange={v=>patchProfile('description',v)}/>
      <TextField label="Nombres alternativos (uno por línea)" area value={(profile.aliases??[]).join('\n')} onChange={v=>changeList('aliases',v)}/>
      <TextField label="Aviso de identificación pendiente" area value={profile.identificationNote??''} onChange={v=>patchProfile('identificationNote',v)}/>
    </div></fieldset>
    <fieldset disabled={busy||uploading||!ready}><legend>Disponibilidad y recintos</legend><div className="fauna-fields">
      <ChoiceField label="Estado de la especie" value={record.visitStatus} onChange={v=>setRecord(r=>({...r,visitStatus:v as SpeciesRecord['visitStatus']}))} options={{available:'Verde · Disponible para la visita',unavailable:'Ámbar · Especie en cuarentena',maintenance:'Rojo · Recinto en mantenimiento'}}/>
      <TextField label="Aviso público para visitantes" area value={record.publicNotice} onChange={v=>setRecord(r=>({...r,publicNotice:v}))}/>
    </div>
    <div className="fauna-assignments mt-6" role="group" aria-label="Recintos de la especie">{enclosures.map(e=><label key={e.id} className="fauna-check"><input type="checkbox" checked={record.enclosureIds.includes(e.id)} onChange={event=>setRecord(r=>({...r,enclosureIds:event.target.checked?[...r.enclosureIds,e.id]:r.enclosureIds.filter(id=>id!==e.id)}))}/><span>{e.n}. {e.name}</span></label>)}</div></fieldset>
    <fieldset disabled={busy||uploading||!ready}><legend>Imagen</legend><div className="fauna-fields">
      <MediaField label="Imagen principal (ruta o archivo subido)" value={profile.heroImage??''} onChange={changeHeroImage} onBusy={reportUpload}/>
      {hasOwnPhoto&&<>
        <label className="fauna-check"><input type="checkbox" checked={!profile.imageIsPlaceholder} onChange={e=>patchProfile('imageIsPlaceholder',!e.target.checked)}/>Mostrar la foto en Explorar</label>
        <TextField label="Crédito de la foto" value={profile.imageCredit??''} onChange={v=>patchProfile('imageCredit',v)}/>
        <TextField label="Enlace a la foto original" type="url" value={profile.imageSourceUrl??''} onChange={v=>patchProfile('imageSourceUrl',v)}/>
        <TextField label="Enlace a la licencia" type="url" value={profile.imageLicenseUrl??''} onChange={v=>patchProfile('imageLicenseUrl',v)}/>
      </>}
    </div>
    </fieldset>
    <fieldset disabled={busy||uploading||!ready}><legend>Audio</legend><div className="fauna-fields">
      <MediaField label="Audio (opcional)" value={profile.soundFile??''} onChange={v=>patchProfile('soundFile',v)} audio onBusy={reportUpload}/>
    </div></fieldset>
    <fieldset disabled={busy||uploading||!ready}><legend>Contenido educativo</legend><div className="fauna-fields">
      <div className="fauna-field">
        <label htmlFor="species-uicn">Clasificación UICN</label>
        <select id="species-uicn" required={!initial.version} value={profile.statusLevel==='domestico'?'domestico':uicnCategory(profile)} onChange={event=>{
          const value=event.target.value
          setRecord(r=>({...r,profile:{...r.profile,statusLevel:value as Animal['statusLevel'],conservationStatus:value==='domestico'?'Animal domesticado':UICN_OPTIONS[value]}}))
        }}>
          <option value="" disabled>Selecciona una clasificación</option>
          {Object.entries(UICN_OPTIONS).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          <option value="domestico">{DOMESTIC_STATUS}</option>
        </select>
        {reference && <p className="fauna-hint">Referencia pública: <i>{reference.taxon}</i> · {reference.label}. Selecciona una categoría propia solo si ya se identificó el ejemplar.</p>}
        {!reference&&profile.statusLevel!=='domestico'&&!uicnCategory(profile)&&<p className="fauna-hint">{profile.conservationStatus || 'Sin asignar'}. Selecciona una categoría cuando se confirme la especie.</p>}
      </div>
      <TextField label="Hábitat (un dato por línea)" area value={profile.habitat.join('\n')} onChange={v=>changeList('habitat',v)}/>
      <TextField label="Alimentación (un dato por línea)" area value={profile.diet.join('\n')} onChange={v=>changeList('diet',v)}/>
    </div>
    {profile.stats.map((stat,i)=><div key={i} className="fauna-repeat"><div className="fauna-fields"><TextField label={`Dato ${i+1}: etiqueta`} required value={stat.label} onChange={v=>patchProfile('stats',profile.stats.map((item,j)=>j===i?{...item,label:v}:item))}/><TextField label={`Dato ${i+1}: valor`} required value={stat.value} onChange={v=>patchProfile('stats',profile.stats.map((item,j)=>j===i?{...item,value:v}:item))}/></div><div className="fauna-actions mt-3"><button type="button" onClick={()=>patchProfile('stats',profile.stats.filter((_,j)=>j!==i))}>Quitar dato {i+1}</button></div></div>)}
    <div className="fauna-actions"><button type="button" onClick={()=>patchProfile('stats',[...profile.stats,{label:'',value:''}])}>Añadir dato clave</button></div>
    {profile.facts.map((fact,i)=><div key={i} className="fauna-repeat"><div className="fauna-fields"><TextField label={`Curiosidad ${i+1}: título`} required value={fact.title} onChange={v=>patchProfile('facts',profile.facts.map((item,j)=>j===i?{...item,title:v}:item))}/><TextField label={`Curiosidad ${i+1}: explicación`} required area value={fact.detail} onChange={v=>patchProfile('facts',profile.facts.map((item,j)=>j===i?{...item,detail:v}:item))}/></div><div className="fauna-actions mt-3"><button type="button" onClick={()=>patchProfile('facts',profile.facts.filter((_,j)=>j!==i))}>Quitar curiosidad {i+1}</button></div></div>)}
    <div className="fauna-actions"><button type="button" onClick={()=>patchProfile('facts',[...profile.facts,{title:'',detail:''}])}>Añadir curiosidad</button></div></fieldset>
    <fieldset disabled={busy||uploading||!ready}><legend>Cuestionario</legend><p className="fauna-hint">Cada pregunta admite de 2 a 6 opciones. Selecciona la correcta y escribe una explicación.</p>
    {profile.quiz.map((q,i)=><details key={i} className="fauna-repeat fauna-question" onInvalidCapture={event=>{event.currentTarget.open=true}}><summary><span>Pregunta {i+1}<span className="fauna-question-preview">{q.question || 'Nueva pregunta'}</span></span><svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14"/><path className="fauna-question-plus" d="M12 5v14"/></svg></summary><div className="fauna-fields">
      <TextField label="Pregunta" wide required value={q.question} onChange={v=>patchProfile('quiz',profile.quiz.map((item,j)=>j===i?{...item,question:v}:item))}/>
      <TextField label="Opciones (una por línea)" area required value={q.options.join('\n')} onChange={v=>patchProfile('quiz',profile.quiz.map((item,j)=>j===i?{...item,options:v.split('\n')}:item))}/>
      <ChoiceField label="Respuesta correcta" value={String(q.correctIndex)} onChange={v=>patchProfile('quiz',profile.quiz.map((item,j)=>j===i?{...item,correctIndex:Number(v)}:item))} options={Object.fromEntries(q.options.map((option,index)=>[String(index),`${index+1}. ${option}`]))}/>
      <TextField label="Explicación de la respuesta" wide area required value={q.explanation} onChange={v=>patchProfile('quiz',profile.quiz.map((item,j)=>j===i?{...item,explanation:v}:item))}/>
    </div><div className="fauna-actions mt-3"><button type="button" disabled={i===0} onClick={()=>{const quiz=[...profile.quiz];[quiz[i-1],quiz[i]]=[quiz[i],quiz[i-1]];patchProfile('quiz',quiz)}}>Subir pregunta {i+1}</button><button type="button" onClick={()=>patchProfile('quiz',profile.quiz.filter((_,j)=>j!==i))}>Quitar pregunta {i+1}</button></div></details>)}
    <div className="fauna-actions"><button type="button" onClick={()=>patchProfile('quiz',[...profile.quiz,{question:'',options:['',''],correctIndex:0,explanation:''}])}>Añadir pregunta</button></div></fieldset>
    <p className="fauna-hint">Guardar una ficha publicada actualiza su información pública. Cambia a Borrador o Archivada para retirarla del directorio. La URL no se modifica para proteger los QR existentes.</p>
    {preview&&<SpeciesPreview record={record} enclosures={enclosures} verified={ready} onClose={()=>setPreview(false)}/>}
  </form>
}
