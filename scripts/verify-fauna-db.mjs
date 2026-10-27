// PostgreSQL embarcado para probar SQL sin tocar una base remota.
// PGLITE_MODULE=file:///.../@electric-sql/pglite/dist/index.js node scripts/verify-fauna-db.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import { validateSpecies } from '../shared/fauna.mjs'
if(!process.env.PGLITE_MODULE)throw new Error('Define PGLITE_MODULE con una instalación de @electric-sql/pglite.')
const {PGlite}=await import(process.env.PGLITE_MODULE)
const db=new PGlite()
const actor='11111111-1111-4111-8111-111111111111'
try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${actor}');
    create schema private;grant usage on schema private to service_role;
    create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`)
  for(const path of ['20261027200802_fauna_cms.sql','20261027200815_fauna_initial_catalog.sql']) await db.exec(await readFile(new URL('../supabase/migrations/'+path,import.meta.url),'utf8'))
  const rows=await db.query('select public.zoo_catalog_read(true) as catalog')
  const catalog=rows.rows[0].catalog
  assert.equal(catalog.species.length,57);assert.equal(catalog.enclosures.length,57)
  for(const e of seedCatalog.enclosures)assert.deepEqual(catalog.enclosures.find(row=>row.id===e.id).position,e.position)
  assert.ok(catalog.species.every(s=>s.visitStatus==='available'))
  const mutate=async(action,record,version)=>{
    await db.exec('set role service_role')
    try{return await db.query('select public.zoo_catalog_change($1,$2::jsonb,$3,$4::uuid)',[action,JSON.stringify(record),version,actor])}finally{await db.exec('reset role')}
  }
  const record=validateSpecies({...catalog.species[0],visitStatus:'unavailable',publicNotice:'No disponible temporalmente.'})
  await mutate('species-save',record,1)
  assert.equal((await db.query('select version,visit_status from public.zoo_species where slug=$1',[record.slug])).rows[0].version,2)
  await assert.rejects(mutate('species-save',record,1),e=>e.code==='40001')
  const saved=await db.query('select * from public.zoo_species_enclosures where species_slug=$1',[record.slug])
  assert.equal(saved.rows.length,record.enclosureIds.length)
  await assert.rejects(mutate('species-save',{...record,enclosureIds:['missing-enclosure']},2),e=>e.code==='23503')
  assert.equal((await db.query('select version from public.zoo_species where slug=$1',[record.slug])).rows[0].version,2)
  assert.equal((await db.query('select count(*)::integer as total from public.zoo_species_enclosures where species_slug=$1',[record.slug])).rows[0].total,record.enclosureIds.length)
  const newRecord=validateSpecies({...record,slug:'prueba-cms',profile:{...record.profile,slug:'prueba-cms',name:'Prueba CMS'},publication:'draft'})
  await mutate('species-save',newRecord,0)
  await assert.rejects(mutate('species-save',newRecord,0),e=>e.code==='40001')
  for(const role of ['anon','authenticated']) {
    await db.exec(`set role ${role}`)
    assert.equal((await db.query("select count(*)::integer as total from public.zoo_species where slug='prueba-cms'")).rows[0].total,0)
    await assert.rejects(db.query("insert into public.zoo_enclosures(id,number,name,status) values('bad',998,'Bad','open')"),e=>e.code==='42501')
    await assert.rejects(db.query("update public.zoo_species set visit_status='available'"),e=>e.code==='42501')
    await assert.rejects(db.query('delete from public.zoo_species_enclosures'),e=>e.code==='42501')
    await assert.rejects(db.query('select public.zoo_catalog_read(true)'),e=>e.code==='42501')
    await assert.rejects(db.query('select * from private.zoo_catalog_audit'),e=>e.code==='42501')
    await db.exec('reset role')
  }
  const firstEnclosure=catalog.enclosures.find(e=>record.enclosureIds.includes(e.id))
  await assert.rejects(mutate('enclosure-delete',{id:firstEnclosure.id},1),e=>e.code==='23503')
  await mutate('enclosure-save',{...firstEnclosure,status:'maintenance',n:90},1)
  assert.equal((await db.query('select number,status from public.zoo_enclosures where id=$1',[firstEnclosure.id])).rows[0].number,90)
  await mutate('species-delete',{slug:newRecord.slug},1)
  assert.equal((await db.query("select count(*)::integer as total from public.zoo_species where slug='prueba-cms'")).rows[0].total,0)
  assert.equal((await db.query('select count(*)::integer as total from private.zoo_catalog_audit')).rows[0].total,4)
  await db.exec(await readFile(new URL('../supabase/tests/fauna_security.sql',import.meta.url),'utf8'))
  console.log('PASS PostgreSQL: importación 57/57, coordenadas exactas, CRUD, bloqueo de versiones, rollback de relaciones, RLS/grants y auditoría privada. Sin conexión remota.')
}catch(error){console.error('SQL verification failed:',{message:error.message,code:error.code,where:error.where});process.exitCode=1}finally{await db.close()}
