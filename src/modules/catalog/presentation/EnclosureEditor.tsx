import { useEffect, useRef, useState } from 'react'
import type { EnclosureRecord } from '../domain/index'
import { ChoiceField, TextField } from './FaunaFields'
import { MAP_TRAILS } from '../domain/index'
import { validateEnclosure } from '../../../../shared/fauna.mjs'

export default function EnclosureEditor({initial,onSave,onCancel,onEditing}:{initial:EnclosureRecord;onSave:(record:EnclosureRecord)=>Promise<void>;onCancel:()=>void;onEditing:(dirty:boolean)=>void}) {
  const [record,setRecord]=useState(()=>structuredClone(initial))
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const heading=useRef<HTMLHeadingElement>(null)
  const errorRef=useRef<HTMLParagraphElement>(null)
  const saving=useRef(false)
  useEffect(()=>{heading.current?.focus()},[])
  useEffect(()=>{if(error)errorRef.current?.focus()},[error])
  const dirty=JSON.stringify(initial)!==JSON.stringify(record)
  useEffect(()=>{onEditing(dirty||busy);return()=>onEditing(false)},[dirty,busy,onEditing])
  useEffect(()=>{if(!dirty)return;const handler=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler)},[dirty])
  async function save(event:React.FormEvent){event.preventDefault();if(saving.current)return;setError('');try{validateEnclosure(record)}catch(cause){setError((cause as Error).message);return}setBusy(true);saving.current=true;try{await onSave(record)}catch(cause){setError((cause as Error).message)}finally{setBusy(false);saving.current=false}}
  return <form className="fauna-form" aria-label="Editor de recinto" onSubmit={save}>
    <h3 ref={heading} tabIndex={-1} className="fauna-editor-heading font-heading text-2xl font-semibold">{initial.version?'Editar recinto':'Nuevo recinto'}</h3>
    <div className="fauna-editor-bar fauna-actions"><button type="submit" disabled={busy}>{busy?'Guardando recinto…':'Guardar recinto'}</button><button type="button" disabled={busy} onClick={()=>{if(!dirty||window.confirm('¿Descartar los cambios de este recinto?'))onCancel()}}>Cancelar edición</button><span className="fauna-hint" role="status">{dirty?'Cambios sin guardar':'Sin cambios pendientes'}</span></div>
    {error&&<p ref={errorRef} tabIndex={-1} role="alert" className="fauna-error">{error}</p>}
    <fieldset disabled={busy}><legend>Recinto y estado</legend><div className="fauna-fields">
      <TextField label="Número del recinto" type="number" min={1} max={999} required value={Number.isNaN(record.n)?'':String(record.n)} onChange={v=>setRecord(r=>({...r,n:v?Number(v):NaN}))}/>
      <TextField label="Nombre del recinto" required value={record.name} onChange={v=>setRecord(r=>({...r,name:v}))}/>
      <ChoiceField label="Estado del recinto" value={record.status} onChange={v=>setRecord(r=>({...r,status:v as EnclosureRecord['status']}))} options={{open:'Abierto',maintenance:'En mantenimiento (rojo)'}}/>
      <TextField label="Aviso público" area value={record.publicNotice} onChange={v=>setRecord(r=>({...r,publicNotice:v}))}/>
    </div></fieldset>
    <fieldset disabled={busy}><legend>Posición en el mapa</legend><p className="fauna-hint">Las coordenadas usan el plano original de 1920 × 1080. No las cambies si el recinto no se ha movido. También puedes tocar el esquema y ajustar los valores con el teclado.</p>
      <label className="fauna-check"><input type="checkbox" checked={record.position!==null} onChange={e=>setRecord(r=>({...r,position:e.target.checked?[960,540]:null}))}/>Mostrar un número en el mapa</label>
      {record.position&&<><div className="fauna-fields mb-4"><TextField label="Posición X (0–1920)" type="number" min={0} max={1920} step="any" required value={Number.isNaN(record.position[0])?'':String(record.position[0])} onChange={v=>setRecord(r=>({...r,position:[v===''?NaN:Number(v),r.position![1]]}))}/><TextField label="Posición Y (0–1080)" type="number" min={0} max={1080} step="any" required value={Number.isNaN(record.position[1])?'':String(record.position[1])} onChange={v=>setRecord(r=>({...r,position:[r.position![0],v===''?NaN:Number(v)]}))}/></div>
      <div className="fauna-position"><div className="fauna-position-inner" onClick={e=>{if(busy)return;const rect=e.currentTarget.getBoundingClientRect();setRecord(r=>({...r,position:[Math.round((e.clientX-rect.left)/rect.width*1920),Math.round((e.clientY-rect.top)/rect.height*1080)]}))}}>
        <svg viewBox="0 0 1920 1080" aria-hidden="true" className="schematic-trails"><g fill="none" stroke="#ccd7c7" strokeWidth="18" strokeLinecap="round">{MAP_TRAILS.map((d,i)=><path key={i} d={d}/>)}</g></svg>
        {record.position.every(Number.isFinite)&&<span className={`map-number map-number--${record.status==='maintenance'?'maintenance':'available'}`} style={{left:`${record.position[0]/1920*100}%`,top:`${record.position[1]/1080*100}%`}}>{Number.isNaN(record.n)?'—':record.n}</span>}
      </div></div></>}
    </fieldset>
  </form>
}
