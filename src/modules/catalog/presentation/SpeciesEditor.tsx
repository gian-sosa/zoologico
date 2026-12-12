import { useCallback, useEffect, useRef, useState } from 'react'
import type { Animal } from '../../../features/animals/animals.data.ts'
import type { EnclosureRecord, SpeciesRecord } from '../domain/index'
import { ChoiceField, MediaField, TextField } from './FaunaFields'
import { validateSpecies } from '../../../../shared/fauna.mjs'
import SpeciesPreview from './SpeciesPreview'
import DistributionEditor from './DistributionEditor'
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

  const publicationMeta: Record<SpeciesRecord['publication'], { label: string; cls: string }> = {
    published: { label: 'Publicada', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
    draft: { label: 'Borrador', cls: 'border-amber-200 bg-amber-50 text-amber-800' },
    archived: { label: 'Archivada', cls: 'border-border bg-muted text-muted-foreground' },
  }
  const visitMeta: Record<SpeciesRecord['visitStatus'], { label: string; cls: string; dot: string }> = {
    available: { label: 'Disponible', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600' },
    unavailable: { label: 'En cuarentena', cls: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
    maintenance: { label: 'En mantenimiento', cls: 'border-red-200 bg-red-50 text-red-800', dot: 'bg-red-600' },
  }
  const sectionLinks = [
    { id: 'sec-identidad', label: '1. Identificación', dot: 'bg-emerald-500' },
    { id: 'sec-disponibilidad', label: '2. Recintos y visita', dot: 'bg-amber-500' },
    { id: 'sec-multimedia', label: '3. Imagen y audio', dot: 'bg-sky-500' },
    { id: 'sec-educativo', label: '4. Contenido educativo', dot: 'bg-teal-500' },
    { id: 'sec-distribucion', label: '5. Distribución geográfica', dot: 'bg-green-600' },
    { id: 'sec-cuestionario', label: `6. Cuestionario (${profile.quiz.length})`, dot: 'bg-violet-500' },
  ]

  return <form onSubmit={save} className="mt-6 space-y-6 max-w-5xl" aria-label="Editor de ficha">
    {/* CABECERA CON RESUMEN DE LA ESPECIE */}
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          {profile.heroImage ? (
            <img
              src={profile.heroImage}
              alt=""
              className="size-16 shrink-0 rounded-2xl border border-border object-cover bg-muted shadow-xs"
            />
          ) : (
            <div className="grid size-16 shrink-0 place-items-center rounded-2xl border border-emerald-200 bg-emerald-50 text-xl font-bold text-emerald-800">
              {(profile.name || 'F').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 ref={heading} tabIndex={-1} className="fauna-editor-heading mt-0 font-heading text-2xl font-semibold text-foreground">
                {!ready ? 'Ficha de referencia' : initial.version ? 'Editar ficha' : 'Nueva ficha'}
              </h3>
              <span className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${publicationMeta[record.publication].cls}`}>
                {publicationMeta[record.publication].label}
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${visitMeta[record.visitStatus].cls}`}>
                <span className={`size-1.5 rounded-full ${visitMeta[record.visitStatus].dot}`} aria-hidden="true" />
                {visitMeta[record.visitStatus].label}
              </span>
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {profile.name ? <strong className="font-semibold text-foreground">{profile.name}</strong> : 'Sin nombre aún'}
              {profile.scientificName && <span className="ml-2 italic">({profile.scientificName})</span>}
              <span className="ml-2">· {record.enclosureIds.length} {record.enclosureIds.length === 1 ? 'recinto' : 'recintos'} · {profile.quiz.length} {profile.quiz.length === 1 ? 'pregunta' : 'preguntas'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* BARRA DE ACCIONES STICKY */}
      <div className="sticky top-20 z-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={busy || uploading || !ready}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd"/></svg>
            <span>{busy ? 'Guardando ficha…' : 'Guardar ficha'}</span>
          </button>
          <button
            type="button"
            disabled={busy || uploading}
            onClick={() => setPreview(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <svg className="size-4 shrink-0 text-muted-foreground" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" transform="scale(0.83) translate(0 0)"/><circle cx="10" cy="10" r="2.2"/></svg>
            <span>Previsualizar ficha</span>
          </button>
          <button
            type="button"
            disabled={busy || uploading}
            onClick={cancel}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <span>Cancelar edición</span>
          </button>
        </div>
        <span
          role="status"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${uploading ? 'border-sky-200 bg-sky-50 text-sky-800' : dirty ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-border bg-muted/60 text-muted-foreground'}`}
        >
          <span className={`size-1.5 rounded-full ${uploading ? 'bg-sky-500 animate-pulse' : dirty ? 'bg-amber-500' : 'bg-emerald-500'}`} aria-hidden="true" />
          {uploading ? 'Subiendo recurso…' : dirty ? 'Cambios sin guardar' : 'Sin cambios pendientes'}
        </span>
      </div>

      {/* ÍNDICE RÁPIDO DE SECCIONES */}
      <nav aria-label="Secciones del editor de ficha" className="mt-4 flex flex-wrap gap-2">
        {sectionLinks.map(sec => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted"
          >
            <span className={`size-2 rounded-full ${sec.dot}`} aria-hidden="true" />
            <span>{sec.label}</span>
          </a>
        ))}
      </nav>
    </div>

    {!ready && (
      <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm font-medium text-amber-900">
        Vista de referencia: falta habilitar la base de datos. No se guardarán cambios.
      </p>
    )}
    {error && (
      <p ref={errorRef} tabIndex={-1} role="alert" className="fauna-error m-0 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-800">
        {error}
      </p>
    )}

    {/* SECCIÓN 1: IDENTIFICACIÓN Y PUBLICACIÓN */}
    <fieldset id="sec-identidad" aria-labelledby="sec-identidad-title" disabled={busy || uploading || !ready} className="scroll-mt-36 overflow-hidden rounded-3xl border border-emerald-200/80 bg-card shadow-sm">
      <div className="flex items-center gap-3.5 border-b border-emerald-100 bg-emerald-50/70 px-6 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white shadow-xs" aria-hidden="true">
          <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.253a.25.25 0 0 1 .244.304l-.459 2.066A1.75 1.75 0 0 0 10.747 15H11a.75.75 0 0 0 0-1.5h-.253a.25.25 0 0 1-.244-.304l.459-2.066A1.75 1.75 0 0 0 9.253 9H9Z" clipRule="evenodd"/></svg>
        </span>
        <div>
          <legend id="sec-identidad-title" className="mb-0 font-heading text-lg font-bold text-emerald-950">Identificación y publicación</legend>
          <p className="text-xs text-emerald-800/80">Datos principales de la especie, su URL pública y su visibilidad en el directorio.</p>
        </div>
      </div>
      <div className="p-6 space-y-5">
        <div className="fauna-fields">
          <TextField label="Nombre común" required value={profile.name} onChange={v => patchProfile('name', v)} />
          <TextField label="Nombre científico" value={profile.scientificName} onChange={v => patchProfile('scientificName', v)} />
          <TextField label="URL de la ficha (no cambia después de crearla)" value={record.slug} disabled={initial.version > 0} required onChange={v => setRecord(r => ({...r, slug: v, profile: {...r.profile, slug: v}}))} />
          <ChoiceField label="Publicación" value={record.publication} onChange={v => setRecord(r => ({...r, publication: v as SpeciesRecord['publication']}))} options={{draft: 'Borrador', published: 'Publicada', archived: 'Archivada'}} />
          <TextField label="Frase de presentación" wide value={profile.tagline} onChange={v => patchProfile('tagline', v)} />
          <TextField label="Descripción" required area wide value={profile.description} onChange={v => patchProfile('description', v)} />
        </div>
        <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-900">Búsqueda e identificación interna</p>
          <div className="fauna-fields">
            <TextField label="Nombres alternativos (uno por línea)" area value={(profile.aliases ?? []).join('\n')} onChange={v => changeList('aliases', v)} />
            <TextField label="Aviso de identificación pendiente" area value={profile.identificationNote ?? ''} onChange={v => patchProfile('identificationNote', v)} />
          </div>
        </div>
      </div>
    </fieldset>

    {/* SECCIÓN 2: DISPONIBILIDAD Y RECINTOS */}
    <fieldset id="sec-disponibilidad" aria-labelledby="sec-disponibilidad-title" disabled={busy || uploading || !ready} className="scroll-mt-36 overflow-hidden rounded-3xl border border-amber-200/80 bg-card shadow-sm">
      <div className="flex items-center gap-3.5 border-b border-amber-100 bg-amber-50/70 px-6 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-600 text-white shadow-xs" aria-hidden="true">
          <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd"/></svg>
        </span>
        <div>
          <legend id="sec-disponibilidad-title" className="mb-0 font-heading text-lg font-bold text-amber-950">Disponibilidad y recintos</legend>
          <p className="text-xs text-amber-800/80">Define el estado de visita y asigna los recintos donde aparece en el mapa interactivo.</p>
        </div>
      </div>
      <div className="p-6 space-y-5">
        <div className="fauna-fields">
          <ChoiceField label="Estado de la especie" value={record.visitStatus} onChange={v => setRecord(r => ({...r, visitStatus: v as SpeciesRecord['visitStatus']}))} options={{available: 'Verde · Disponible para la visita', unavailable: 'Ámbar · Especie en cuarentena', maintenance: 'Rojo · Recinto en mantenimiento'}} />
          <TextField label="Aviso público para visitantes" area value={record.publicNotice} onChange={v => setRecord(r => ({...r, publicNotice: v}))} />
        </div>
        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">Recintos asignados en el mapa</span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900 tabular-nums">
              {record.enclosureIds.length} {record.enclosureIds.length === 1 ? 'seleccionado' : 'seleccionados'}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-background/60 p-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Recintos de la especie">
            {enclosures.map(e => {
              const checked = record.enclosureIds.includes(e.id)
              return (
                <label
                  key={e.id}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${checked ? 'border-amber-400 bg-amber-50 text-amber-950 shadow-2xs' : 'border-border/80 bg-card text-foreground hover:bg-muted/60'}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    className="size-4 shrink-0 accent-amber-700"
                    onChange={event => setRecord(r => ({...r, enclosureIds: event.target.checked ? [...r.enclosureIds, e.id] : r.enclosureIds.filter(id => id !== e.id)}))}
                  />
                  <span className="truncate">{e.n}. {e.name}</span>
                </label>
              )
            })}
          </div>
        </div>
      </div>
    </fieldset>

    {/* SECCIÓN 3: MULTIMEDIA (IMAGEN Y AUDIO) */}
    <fieldset id="sec-multimedia" aria-labelledby="sec-multimedia-title" disabled={busy || uploading || !ready} className="scroll-mt-36 overflow-hidden rounded-3xl border border-sky-200/80 bg-card shadow-sm">
      <div className="flex items-center gap-3.5 border-b border-sky-100 bg-sky-50/70 px-6 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-600 text-white shadow-xs" aria-hidden="true">
          <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M1 5.25A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25v9.5A2.25 2.25 0 0 1 16.75 17H3.25A2.25 2.25 0 0 1 1 14.75v-9.5Zm1.5 5.81v3.69c0 .414.336.75.75.75h13.5a.75.75 0 0 0 .75-.75v-2.69l-2.22-2.219a.75.75 0 0 0-1.06 0l-1.91 1.909.47.47a.75.75 0 1 1-1.06 1.06L6.53 8.091a.75.75 0 0 0-1.06 0l-2.97 2.97ZM12 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" clipRule="evenodd"/></svg>
        </span>
        <div>
          <legend id="sec-multimedia-title" className="mb-0 font-heading text-lg font-bold text-sky-950">Imagen y audio</legend>
          <p className="text-xs text-sky-800/80">Fotografía principal de la especie, créditos de licencia y sonido ambiental opcional.</p>
        </div>
      </div>
      <div className="p-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-sky-100 bg-sky-50/30 p-4 space-y-4">
          <p className="text-sm font-bold text-sky-950">Fotografía principal</p>
          <div className="fauna-fields">
            <MediaField label="Imagen principal (ruta o archivo subido)" value={profile.heroImage ?? ''} onChange={changeHeroImage} onBusy={reportUpload} />
            {hasOwnPhoto && (
              <div className="fauna-field--wide space-y-3 rounded-xl border border-sky-200/80 bg-card p-3.5">
                <label className="fauna-check text-sm font-semibold text-foreground">
                  <input type="checkbox" className="accent-sky-700" checked={!profile.imageIsPlaceholder} onChange={e => patchProfile('imageIsPlaceholder', !e.target.checked)} />
                  <span>Mostrar la foto en Explorar</span>
                </label>
                <div className="fauna-fields">
                  <TextField label="Crédito de la foto" value={profile.imageCredit ?? ''} onChange={v => patchProfile('imageCredit', v)} />
                  <TextField label="Enlace a la foto original" type="url" value={profile.imageSourceUrl ?? ''} onChange={v => patchProfile('imageSourceUrl', v)} />
                  <TextField label="Enlace a la licencia" wide type="url" value={profile.imageLicenseUrl ?? ''} onChange={v => patchProfile('imageLicenseUrl', v)} />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-100 bg-sky-50/30 p-4 space-y-4 self-start">
          <p className="text-sm font-bold text-sky-950">Audio de la especie</p>
          <div className="fauna-fields">
            <MediaField label="Audio (opcional)" value={profile.soundFile ?? ''} onChange={v => patchProfile('soundFile', v)} audio onBusy={reportUpload} />
          </div>
        </div>
      </div>
    </fieldset>

    {/* SECCIÓN 4: CONTENIDO EDUCATIVO */}
    <fieldset id="sec-educativo" aria-labelledby="sec-educativo-title" disabled={busy || uploading || !ready} className="scroll-mt-36 overflow-hidden rounded-3xl border border-teal-200/80 bg-card shadow-sm">
      <div className="flex items-center gap-3.5 border-b border-teal-100 bg-teal-50/70 px-6 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-700 text-white shadow-xs" aria-hidden="true">
          <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.75 16.82A7.462 7.462 0 0 1 15 15.5c.71 0 1.396.098 2.046.282A.75.75 0 0 0 18 15.06v-11a.75.75 0 0 0-.546-.721A9.006 9.006 0 0 0 15 3a8.963 8.963 0 0 0-4.25 1.065V16.82ZM9.25 4.065A8.963 8.963 0 0 0 5 3c-.85 0-1.673.118-2.454.339A.75.75 0 0 0 2 4.06v11a.75.75 0 0 0 .954.721A7.506 7.506 0 0 1 5 15.5c1.579 0 3.042.487 4.25 1.32V4.065Z"/></svg>
        </span>
        <div>
          <legend id="sec-educativo-title" className="mb-0 font-heading text-lg font-bold text-teal-950">Contenido educativo</legend>
          <p className="text-xs text-teal-800/80">Estado de conservación UICN, hábitat, alimentación, datos clave y curiosidades.</p>
        </div>
      </div>
      <div className="p-6 space-y-6">
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4">
          <div className="fauna-field">
            <label htmlFor="species-uicn" className="text-sm font-bold text-teal-950">Clasificación UICN</label>
            <select id="species-uicn" required={!initial.version} value={profile.statusLevel === 'domestico' ? 'domestico' : uicnCategory(profile)} onChange={event => {
              const value = event.target.value
              setRecord(r => ({...r, profile: {...r.profile, statusLevel: value as Animal['statusLevel'], conservationStatus: value === 'domestico' ? 'Animal domesticado' : UICN_OPTIONS[value]}}))
            }}>
              <option value="" disabled>Selecciona una clasificación</option>
              {Object.entries(UICN_OPTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              <option value="domestico">{DOMESTIC_STATUS}</option>
            </select>
            {reference && <p className="text-xs text-teal-900">Referencia pública: <i>{reference.taxon}</i> · {reference.label}. Selecciona una categoría propia solo si ya se identificó el ejemplar.</p>}
            {!reference && profile.statusLevel !== 'domestico' && !uicnCategory(profile) && <p className="text-xs text-teal-900">{profile.conservationStatus || 'Sin asignar'}. Selecciona una categoría cuando se confirme la especie.</p>}
          </div>
        </div>

        <div className="fauna-fields">
          <TextField label="Hábitat (un dato por línea)" area value={profile.habitat.join('\n')} onChange={v => changeList('habitat', v)} />
          <TextField label="Alimentación (un dato por línea)" area value={profile.diet.join('\n')} onChange={v => changeList('diet', v)} />
        </div>

        {/* DATOS CLAVE */}
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-heading text-base font-bold text-foreground">Datos clave ({profile.stats.length})</h4>
              <p className="text-xs text-muted-foreground">Métricas rápidas como peso, tamaño, esperanza de vida o altitud.</p>
            </div>
            <button
              type="button"
              onClick={() => patchProfile('stats', [...profile.stats, {label: '', value: ''}])}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
            >
              <span>+ Añadir dato clave</span>
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.stats.map((stat, i) => (
              <div key={i} className="rounded-2xl border border-border bg-background/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-900">Dato #{i + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchProfile('stats', profile.stats.filter((_, j) => j !== i))}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Quitar dato {i + 1}
                  </button>
                </div>
                <div className="space-y-3">
                  <TextField label={`Dato ${i + 1}: etiqueta`} required value={stat.label} onChange={v => patchProfile('stats', profile.stats.map((item, j) => j === i ? {...item, label: v} : item))} />
                  <TextField label={`Dato ${i + 1}: valor`} required value={stat.value} onChange={v => patchProfile('stats', profile.stats.map((item, j) => j === i ? {...item, value: v} : item))} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CURIOSIDADES */}
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-heading text-base font-bold text-foreground">Curiosidades ({profile.facts.length})</h4>
              <p className="text-xs text-muted-foreground">Datos sorprendentes que despiertan el interés del visitante.</p>
            </div>
            <button
              type="button"
              onClick={() => patchProfile('facts', [...profile.facts, {title: '', detail: ''}])}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
            >
              <span>+ Añadir curiosidad</span>
            </button>
          </div>
          <div className="grid gap-3">
            {profile.facts.map((fact, i) => (
              <div key={i} className="rounded-2xl border border-border bg-background/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-900">Curiosidad #{i + 1}</span>
                  <button
                    type="button"
                    onClick={() => patchProfile('facts', profile.facts.filter((_, j) => j !== i))}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Quitar curiosidad {i + 1}
                  </button>
                </div>
                <div className="fauna-fields">
                  <TextField label={`Curiosidad ${i + 1}: título`} required value={fact.title} onChange={v => patchProfile('facts', profile.facts.map((item, j) => j === i ? {...item, title: v} : item))} />
                  <TextField label={`Curiosidad ${i + 1}: explicación`} required area value={fact.detail} onChange={v => patchProfile('facts', profile.facts.map((item, j) => j === i ? {...item, detail: v} : item))} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </fieldset>

    <DistributionEditor profile={profile} disabled={busy || uploading || !ready} onChange={value => patchProfile('distribution', value)} />

    {/* SECCIÓN 6: CUESTIONARIO */}
    <fieldset id="sec-cuestionario" aria-labelledby="sec-cuestionario-title" disabled={busy || uploading || !ready} className="scroll-mt-36 overflow-hidden rounded-3xl border border-violet-200/80 bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-violet-50/70 px-6 py-4">
        <div className="flex items-center gap-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-700 text-white shadow-xs" aria-hidden="true">
            <svg className="size-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM8.94 6.94a.75.75 0 1 1-1.061-1.061 3 3 0 1 1 2.871 5.026v.345a.75.75 0 0 1-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 1 0 8.94 6.94ZM10 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd"/></svg>
          </span>
          <div>
            <legend id="sec-cuestionario-title" className="mb-0 font-heading text-lg font-bold text-violet-950">Cuestionario ({profile.quiz.length})</legend>
            <p className="text-xs text-violet-800/80">Cada pregunta admite de 2 a 6 opciones. Selecciona la correcta y escribe una explicación.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => patchProfile('quiz', [...profile.quiz, {question: '', options: ['', ''], correctIndex: 0, explanation: ''}])}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3.5 py-2 text-xs font-semibold text-violet-900 shadow-2xs transition-colors hover:bg-violet-100"
        >
          <span>+ Añadir pregunta</span>
        </button>
      </div>
      <div className="p-6 space-y-3">
        {profile.quiz.map((q, i) => (
          <details
            key={i}
            className="fauna-question rounded-2xl border border-violet-200/70 bg-background/70 px-4 py-1 open:bg-card open:shadow-xs"
            onInvalidCapture={event => {event.currentTarget.open = true}}
          >
            <summary className="py-3">
              <span className="flex items-center gap-3 min-w-0">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-violet-100 text-xs font-bold text-violet-900 tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-foreground">Pregunta {i + 1}</span>
                  <span className="fauna-question-preview mt-0.5 text-xs text-muted-foreground">{q.question || 'Nueva pregunta'}</span>
                </span>
              </span>
              <svg className="size-5 shrink-0 text-violet-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14"/><path className="fauna-question-plus" d="M12 5v14"/></svg>
            </summary>
            <div className="border-t border-border/80 pt-4 pb-3 space-y-4">
              <div className="fauna-fields">
                <TextField label="Pregunta" wide required value={q.question} onChange={v => patchProfile('quiz', profile.quiz.map((item, j) => j === i ? {...item, question: v} : item))} />
                <TextField label="Opciones (una por línea)" area required value={q.options.join('\n')} onChange={v => patchProfile('quiz', profile.quiz.map((item, j) => j === i ? {...item, options: v.split('\n')} : item))} />
                <ChoiceField label="Respuesta correcta" value={String(q.correctIndex)} onChange={v => patchProfile('quiz', profile.quiz.map((item, j) => j === i ? {...item, correctIndex: Number(v)} : item))} options={Object.fromEntries(q.options.map((option, index) => [String(index), `${index + 1}. ${option}`]))} />
                <TextField label="Explicación de la respuesta" wide area required value={q.explanation} onChange={v => patchProfile('quiz', profile.quiz.map((item, j) => j === i ? {...item, explanation: v} : item))} />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => {const quiz = [...profile.quiz]; [quiz[i - 1], quiz[i]] = [quiz[i], quiz[i - 1]]; patchProfile('quiz', quiz)}}
                  className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40"
                >
                  Subir pregunta {i + 1}
                </button>
                <button
                  type="button"
                  onClick={() => patchProfile('quiz', profile.quiz.filter((_, j) => j !== i))}
                  className="inline-flex min-h-9 items-center rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Quitar pregunta {i + 1}
                </button>
              </div>
            </div>
          </details>
        ))}
        {!profile.quiz.length && (
          <p className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/30 p-5 text-center text-xs text-muted-foreground">
            Esta ficha aún no tiene preguntas en su cuestionario. Haz clic en <strong>+ Añadir pregunta</strong> para crear la primera.
          </p>
        )}
      </div>
    </fieldset>

    <p className="rounded-2xl border border-border bg-muted/40 px-5 py-3.5 text-xs text-muted-foreground">
      Guardar una ficha publicada actualiza su información pública. Cambia a <strong>Borrador</strong> o <strong>Archivada</strong> para retirarla del directorio. La URL no se modifica para proteger los QR existentes.
    </p>
    {preview && <SpeciesPreview record={record} enclosures={enclosures} verified={ready} onClose={() => setPreview(false)} />}
  </form>
}
