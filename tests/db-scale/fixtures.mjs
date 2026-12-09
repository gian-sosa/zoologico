// Exclusivamente PGlite local, sin depender de filas, URL o credenciales remotas.
import { identity, asRole } from '../e2e/persistence.mjs'

export const asAdmin = (db, fn) => asRole(db, { role:'authenticated', user:identity('admin') }, fn)
export const asService = (db, fn) => asRole(db, { role:'service_role' }, fn)

export async function seedBatches(db, previous, volume) {
  const limits = (old, n) => [old+1, n]
  const start = performance.now()
  const { rows: [initial] } = await db.query(`select count(*)::int as total from public.zoo_enclosures
    where id not like 'scale-recinto-%'`)
  const roomLimit = 900
  const speciesLimit = 25000
  const batch = await db.transaction(async tx=>{
    await tx.query(`insert into auth.users(id,aud,role,email,is_anonymous,email_confirmed_at)
      select md5('c9-owner-'||g)::uuid, 'authenticated','authenticated',null,true,null
      from generate_series($1::int,$2::int) g`, limits(Math.ceil(previous/5),Math.ceil(volume/5)))
    await tx.query(`with f as (
      select g,md5('c9-doc-'||g)::uuid as id,md5('c9-owner-'||((g-1)/5+1))::uuid as owner_id
      from generate_series($1::int,$2::int) g)
      insert into public.discount_requests (id,owner_id,name,email,document_type,subject,message,
        attachment_path,submission_status,consent_at,"createdAt")
      select id,owner_id,'Persona sintética','mesa@example.test',
        (array['Solicitud','Oficio','Carta','Informe'])[1+g%4],'Solicitud sintética '||g,
        repeat('Contenido de prueba. ',12+(g%9)),
        case when g%5=0 then owner_id::text||'/'||id::text||'.pdf' end,
        case when g%5=0 then 'uploading' else 'received' end,
        '2026-01-01'::timestamptz, '2026-01-01'::timestamptz+(g/7)*interval '1 minute' from f`,limits(previous,volume))
    await tx.query(claimsInsert,limits(previous,volume))
    await tx.query(`insert into public.zoo_enclosures(id,number,name,x,y,status,public_notice)
      select 'scale-recinto-'||g,99+g,'Recinto sintético '||g,100,100,
       case when g%10=0 then 'maintenance' else 'open' end,''
      from generate_series($1::int,$2::int) g`,limits(Math.min(previous,roomLimit),Math.min(volume,roomLimit)))
    await tx.query(`insert into public.zoo_species(slug,profile,publication,visit_status,public_notice)
      select slug,template.profile||jsonb_build_object('slug',slug,'name','Especie sintética '||g),
        case when g%10=0 then 'draft' when g%10=1 then 'archived' else 'published' end,
        case when g%7=0 then 'unavailable' else 'available' end,''
      from (select g,'c9-fauna-'||lpad(g::text,6,'0') as slug from generate_series($1::int,$2::int) g) f
      cross join (select profile from public.zoo_species where slug='alpaca') template`,limits(Math.min(previous,speciesLimit),Math.min(volume,speciesLimit)))
    await tx.query(`insert into public.zoo_species_enclosures(species_slug,enclosure_id)
      select 'c9-fauna-'||lpad(g::text,6,'0'),'scale-recinto-'||(1+(g+shift)%900)
      from generate_series($1::int,$2::int) g
      cross join lateral generate_series(0,case when g%4=0 then 1 else 0 end) shift`,
    limits(Math.min(previous,speciesLimit),Math.min(volume,speciesLimit)))
    await tx.query(`insert into public.staff_audit(actor_id,operation,target_email,target_role,created_at)
      select $3::uuid,'invite','staff-'||g||'@example.test','colaborador','2026-01-01'::timestamptz+(g/7)*interval '1 minute'
      from generate_series($1::int,$2::int) g`,[previous+1,volume,identity('general').id])
    const bounds=limits(Math.min(previous,speciesLimit),Math.min(volume,speciesLimit))
    await tx.query(`insert into private.zoo_catalog_audit(actor_id,action,entity_key,after_data,created_at)
      select $3::uuid,'species-save','c9-fauna-'||lpad(g::text,6,'0'),jsonb_build_object('version',1),
        '2026-01-01'::timestamptz+(g/7)*interval '1 minute'
      from generate_series($1::int,$2::int) g`,[...bounds,identity('admin').id])
    return { syntheticSpecies: Math.min(volume,speciesLimit), syntheticEnclosures:Math.min(volume,roomLimit), seedEnclosures:initial.total }
  })
  await db.exec(`analyze public.discount_requests; analyze public.consumer_claims;
    analyze public.zoo_species; analyze public.zoo_enclosures; analyze public.zoo_species_enclosures;
    analyze public.staff_audit; analyze private.zoo_catalog_audit; analyze public.photo_admins`)
  return { ...batch, seedAndAnalyzeMs:performance.now()-start }
}

export const claimsInsert = `insert into public.consumer_claims
  (id,submission_key,payload_hash,details,provider,receipt_email_status,created_at)
  select md5('c9-claim-'||g)::uuid,md5('c9-key-'||g)::uuid,repeat('a',64),
    jsonb_build_object('name','Persona sintética','document_number','00000000','address','Dirección de prueba',
      'kind',case when g%4=0 then 'Queja' else 'Reclamo' end,
      'detail',repeat('Texto sintético. ',12+(g%5)),'request','Solicitud sintética','conformity',true),
    jsonb_build_object('name','Entidad sintética','address','Dirección de prueba'),
    case when g%20=0 then 'pending' when g%3=0 then 'not_requested' else 'sent' end,
    '2026-01-01'::timestamptz+(g/7)*interval '1 minute'
  from generate_series($1::int,$2::int) g`
