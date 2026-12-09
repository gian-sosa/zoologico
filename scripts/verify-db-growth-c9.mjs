import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { availableParallelism, totalmem } from 'node:os'
import { asRole, identity, seedDatabase, visitor } from '../tests/e2e/persistence.mjs'
import { asAdmin, asService, claimsInsert, seedBatches } from '../tests/db-scale/fixtures.mjs'

const out = resolve(process.env.DB_GROWTH_DIR || 'artifacts/db-scale')
const smoke = process.env.DB_GROWTH_SMOKE === '1'
const sampleCount = smoke ? 3 : 20
const volumes = smoke ? [1000] : [1000,5000,10000,25000,50000,100000]
const threshold = { paginatedMs:100, criticalMs:200 }
const pageSize=50
const evidence={ engine:'PGlite (una instancia, WASM)', environment:'Sin red ni datos de producción', node:process.version,
  arch:process.arch, osParallelism:availableParallelism(), osTotalBytes:totalmem(), simulatedConnectionCount:1,
  sampleCount,warmups:1,threshold,volumes:[],candidate:null }
const start=performance.now()
const db=await seedDatabase()
const reports=[]
const planNodes=(node)=>[node,...(node.Plans??[]).flatMap(planNodes)]
function quantile(values, q) {
  const ordered=values.toSorted((a,b)=>a-b)
  const rank=q===.5?(ordered.length-1)*.5:Math.ceil(q*ordered.length)-1
  const lo=Math.floor(rank), hi=Math.ceil(rank)
  return (ordered[lo]+ordered[hi])/2
}
async function explain(tx, sql, args=[]) {
  return (await tx.query('explain (analyze, buffers, format json) '+sql,args)).rows[0]['QUERY PLAN'][0]
}
function record(label, relation, volume, list, kind='critical', phase='actual') {
  const planning=list.map(x=>x['Planning Time']), timings=list.map(x=>x['Execution Time'])
  const p50=quantile(timings,.5)
  const representative=list.reduce((a,b)=>Math.abs(a['Execution Time']-p50)<=Math.abs(b['Execution Time']-p50)?a:b)
  const plan=representative.Plan
  const nodes=planNodes(plan)
  const leaves=nodes.filter(n=>!(n.Plans??[]).length&&/Scan$/.test(n['Node Type']))
  // Aproximación de filas emitidas/descartadas en nodos de scan, no total de tuplas tocadas por el almacenamiento.
  const examined=leaves.length?leaves.reduce((sum,n)=>sum+((n['Actual Rows']??0)+(n['Rows Removed by Filter']??0)+(n['Rows Removed by Index Recheck']??0))*(n['Actual Loops']??1),0):null
  const row={name:label,relation,volume,phase,kind,n:list.length,returnedRows:plan['Actual Rows'],
    scanRowsApprox:examined, sharedHits:plan['Shared Hit Blocks']??0,sharedReads:plan['Shared Read Blocks']??0,
    tempReads:plan['Temp Read Blocks']??0,tempWrites:plan['Temp Written Blocks']??0,
    scanTypes:[...new Set(nodes.map(n=>n['Node Type']))],
    indexes:[...new Set(nodes.map(n=>n['Index Name']).filter(Boolean))],
    planningP50:quantile(planning,.5),executionP50:p50,executionP95:list.length>=20?quantile(timings,.95):null,
    rawExecutionMs:timings,rawPlanningMs:planning,
    budgetMs:kind==='paginated'?threshold.paginatedMs:threshold.criticalMs }
  row.meetsP95=row.executionP95===null?null:row.executionP95<=row.budgetMs
  reports.push(row)
  return {row,representative}
}
async function run(tx, volume, relation, label, sql, args=[],kind='critical',phase='actual') {
  await explain(tx,sql,args)
  const items=[]
  for(let i=0;i<sampleCount;i++)items.push(await explain(tx,sql,args))
  const {row,representative}=record(label,relation,volume,items,kind,phase)
  await writeFile(join(out,'planes',`${volume}-${phase}-${label}.json`),JSON.stringify(representative,null,2)+'\n')
  return row
}
const docsSql=`select * from public.discount_requests where submission_status='received'`
const docsOrder=` order by "createdAt" desc,id desc limit 50`
const claimsFields='id,code,created_at,provider,details,receipt_email_status,provider_actions,response_text,response_sent_at'
const claimsSql='select '+claimsFields+' from public.consumer_claims'
const claimsOrder=' order by sequence_number desc limit 50'
const pendingSql="select * from public.consumer_claims where receipt_email_status='pending' order by created_at limit 50"
const pendingIndex='c9_candidate_claims_pending_created_idx'
const tables=['public.discount_requests','public.consumer_claims','public.zoo_species','public.zoo_enclosures','public.zoo_species_enclosures',
  'public.staff_audit','private.zoo_catalog_audit','private.daily_submissions','public.photo_admins','public.staff_invitations']
const offsetsFor=n=>[0,Math.floor(n*.30)-1,Math.floor(n*.80)-1]
const keys=rows=>rows.map(x=>x.id)
const bytes=rows=>Buffer.byteLength(JSON.stringify(rows))
async function measuredPages(tx, volume, table, total, variant) {
  const isDocs=variant==='mesa'
  const head=isDocs?docsSql:claimsSql,order=isDocs?docsOrder:claimsOrder
  for(const [i,offset] of offsetsFor(total).entries()){
    const phase=['primera','intermedia','profunda'][i]
    const comparator=isDocs?' where submission_status=\'received\'':''
    const sort=isDocs?'"createdAt" desc,id desc':'sequence_number desc'
    const cols=isDocs?'id,"createdAt"::text as cursor_date':'id,sequence_number::text as cursor_seq'
    const rows=(await tx.query(head+order+' offset $1',[offset])).rows
    assert.equal(rows.length,pageSize)
    const base=await run(tx,volume,table,variant+'-offset-'+phase,head+order+' offset $1',[offset],'paginated')
    if(isDocs&&i===0&&volume>=25000)assert.ok(base.indexes.includes('discount_requests_inbox_idx'),'Índice real de bandeja sin forzar planificador')
    if(!offset)continue
    const {rows:[anchor]}=await tx.query('select '+cols+' from public.'+table+comparator+' order by '+sort+' limit 1 offset $1',[offset-1])
    const params=isDocs?[anchor.cursor_date,anchor.id]:[anchor.cursor_seq]
    const filter=isDocs?' and ("createdAt",id)<($1::timestamptz,$2::uuid)':' where sequence_number<$1::bigint'
    const viaCursor=(await tx.query(head+filter+order,params)).rows
    assert.deepEqual(keys(rows),keys(viaCursor),variant+' cursor conserva orden y las mismas filas')
    await run(tx,volume,table,variant+'-cursor-'+phase,head+filter+order,params,'paginated')
  }

  if(isDocs){
    // Ensayo de recorrido en un snapshot fijo; grupos de 7 comparten fecha y cruzan fronteras.
    let cursor=null
    const seen=[]
    const count=smoke?total:Math.min(total,300)
    while(seen.length<count){
      const filter=cursor?' and ("createdAt",id)<($1::timestamptz,$2::uuid)':''
      const batch=(await tx.query(`select id, "createdAt"::text as cursor_date from public.discount_requests
        where submission_status='received'`+filter+docsOrder,cursor?[cursor.cursor_date,cursor.id]:[])).rows
      assert.ok(batch.length)
      seen.push(...keys(batch));cursor=batch.at(-1)
    }
    assert.equal(new Set(seen).size,seen.length,'No duplicar filas entre páginas')
    const expected=(await tx.query(`select id from public.discount_requests where submission_status='received'
      order by "createdAt" desc,id desc limit $1`,[seen.length])).rows
    assert.deepEqual(seen,keys(expected),'Todas las filas esperadas y en el mismo orden')
  }
}
async function sizes() {
  return (await db.query(`select nspname||'.'||relname as relation,pg_table_size(c.oid)::float8 as table_bytes,
    pg_indexes_size(c.oid)::float8 as index_bytes,pg_total_relation_size(c.oid)::float8 as total_bytes,
    n_live_tup::int as estimated_rows from pg_class c join pg_namespace n on n.oid=c.relnamespace
    join pg_stat_all_tables s on s.relid=c.oid where nspname||'.'||c.relname=any($1::text[]) order by 1`.replace(
      '||relname as relation','||c.relname as relation'),[tables])).rows
}
async function writeCosts(volume,phase,withIndex) {
  const list=[]
  // EXPLAIN de una inserción real, rollback al savepoint. Incluye mantenimiento de índices y creación de identidades.
  await db.transaction(async tx=>{
    for(let i=-1;i<(smoke?3:7);i++){
      await tx.exec('savepoint c9_write')
      const plan=await explain(tx,claimsInsert,[volume+1,volume+500])
      if(i>=0)list.push(plan)
      await tx.exec('rollback to savepoint c9_write; release savepoint c9_write')
    }
  })
  const {row,representative}=record('reclamos-insert-500','consumer_claims',volume,list,'critical',phase)
  await writeFile(join(out,'planes',`${volume}-${phase}-reclamos-insert-500.json`),JSON.stringify(representative,null,2)+'\n')
  return {medianMs:row.executionP50,samples:list.length,withIndex}
}
const serializeSql="select octet_length(public.zoo_catalog_read(false)::text)::int as bytes"
const summarySql=`select slug,profile->>'name' as name,visit_status,version
  from public.zoo_species where publication='published' and slug>$1 order by slug limit 50`
try {
  await mkdir(join(out,'planes'),{recursive:true})
  evidence.bootstrapMs=performance.now()-start
  evidence.postgresql=(await db.query('show server_version')).rows[0].server_version
  let previous=0
  for(const volume of volumes){
    const seed=await seedBatches(db,previous,volume);previous=volume
    const {rows:[inventory]}=await db.query(`select (select count(*) from public.zoo_species)::int as species,
      (select count(*) from public.zoo_enclosures)::int as enclosures,
      (select count(*) from public.zoo_species_enclosures)::int as links,
      (select count(*) from public.staff_audit)::int as staff_audit`)
    assert.ok(inventory.enclosures<=999 && inventory.links>=inventory.species)
    const received=volume*4/5
    const stats=await sizes()
    await asAdmin(db,async tx=>{
      const countSql=`select count(*)::int as n from public.discount_requests where submission_status='received'`
      assert.equal((await tx.query(countSql)).rows[0].n,received)
      assert.equal((await tx.query('select count(id)::int as n from public.consumer_claims')).rows[0].n,volume)
      await measuredPages(tx,volume,'discount_requests',received,'mesa')
      await measuredPages(tx,volume,'consumer_claims',volume,'reclamos')
      await run(tx,volume,'discount_requests','mesa-conteo-exacto',countSql)
      await run(tx,volume,'discount_requests','mesa-lookahead-51',`select id from public.discount_requests
        where submission_status='received' order by "createdAt" desc,id desc limit 51`)
    })
    if(volume===volumes[0]){
      const roles={}
      for(const key of ['general','admin','collaborator',visitor]){
        await asRole(db,{role:'authenticated',user:identity(key)},async tx=>{
          const q=`select (select count(id)::int from public.discount_requests) as documents,
            (select count(id)::int from public.consumer_claims) as claims,
            (select count(*)::int from public.zoo_species where publication<>'published') as non_public_species`
          const {rows:[row]}=await tx.query(q)
          assert.equal(row.documents,['general','admin'].includes(key)?volume:0)
          assert.equal(row.claims,['general','admin'].includes(key)?volume:0)
          assert.equal(row.non_public_species,0)
          // Los informes conservan solo el éxito de la aserción, no identidades.
          roles[key]={documentGate:true,claimGate:true,publicSpeciesGate:true}
        })
      }
      evidence.roles=roles
    }
    const payload=await asService(db,async tx=>{
      await run(tx,volume,'consumer_claims','reclamos-pendientes',pendingSql)
      await run(tx,volume,'consumer_claims','reclamo-por-clave','select * from public.consumer_claims where submission_key=$1::uuid',
        [(await tx.query("select md5('c9-key-1')::uuid as id")).rows[0].id])
      await run(tx,volume,'zoo_species','catalogo-rpc-completo',serializeSql)
      await run(tx,volume,'zoo_species','catalogo-proyeccion-50',summarySql,['c9-fauna-000000'],'paginated')
      const itemSql="select slug,profile,publication,visit_status,version from public.zoo_species where publication='published' and slug=$1"
      await run(tx,volume,'zoo_species','catalogo-ficha',itemSql,['c9-fauna-000002'])
      await run(tx,volume,'zoo_species_enclosures','catalogo-relaciones-especie',
        "select enclosure_id from public.zoo_species_enclosures where species_slug='c9-fauna-000004'")
      await run(tx,volume,'zoo_species_enclosures','catalogo-relaciones-recinto',
        "select species_slug from public.zoo_species_enclosures where enclosure_id='scale-recinto-5'")
      await run(tx,volume,'zoo_enclosures','catalogo-recinto-numero','select * from public.zoo_enclosures where number=103')
      await run(tx,volume,'photo_admins','personal-membresia','select role from public.photo_admins where user_id=$1',[identity('admin').id])
      await run(tx,volume,'staff_audit','auditoria-staff-reciente','select id,created_at,operation from public.staff_audit order by created_at desc,id desc limit 50')
      await run(tx,volume,'zoo_catalog_audit','auditoria-catalogo-actor',
        'select id,action,created_at from private.zoo_catalog_audit where actor_id=$1 order by created_at desc,id desc limit 50',[identity('admin').id])
      return {
        catalogueSqlJsonBytes:(await tx.query(serializeSql)).rows[0].bytes,
        projection50JsonBytes:bytes((await tx.query(summarySql,['c9-fauna-000000'])).rows),
        detailJsonBytes:bytes((await tx.query(itemSql,['c9-fauna-000002'])).rows),
      }
    })
    evidence.volumes.push({volume,received,seed,inventory,stats,payload})
    console.log('volumen',volume,'preparación (ms)',Math.round(seed.seedAndAnalyzeMs),'catálogo (bytes)',payload.catalogueSqlJsonBytes)
  }
  if(!smoke){
    const max=volumes.at(-1)
    const writeBefore=await writeCosts(max,'solo-base',false)
    const beforeSize=(await sizes()).find(row=>row.relation==='public.consumer_claims')
    const indexStart=performance.now()
    // Candidato experimental descartable: no se conecta ni se aplica a Supabase.
    await db.exec(`create index ${pendingIndex} on public.consumer_claims(created_at) where receipt_email_status='pending'`)
    const indexBuildMs=performance.now()-indexStart
    const indexBytes=(await db.query(`select pg_relation_size('public.${pendingIndex}')::float8 as bytes`)).rows[0].bytes
    const after=await asService(db,tx=>run(tx,max,'consumer_claims','reclamos-pendientes',pendingSql,[],'critical','candidato'))
    const writeAfter=await writeCosts(max,'candidato',true)
    evidence.candidate={name:pendingIndex,sql:"created_at where receipt_email_status='pending'",indexBuildMs,indexBytes,beforeSize,afterIndexes:after.indexes,writeBefore,writeAfter}
  }
  evidence.finishedAt=new Date().toISOString()
} finally {
  evidence.queries=reports
  evidence.endRssBytes=process.memoryUsage.rss()
  const fields=['volume','relation','name','phase','n','returnedRows','scanRowsApprox','sharedHits','sharedReads','tempReads','tempWrites','scanTypes',
    'indexes','planningP50','executionP50','executionP95','budgetMs','meetsP95']
  const quote=x=>x===null||x===undefined?'':'"'+String(x).replaceAll('"','""')+'"'
  const csv=fields.join(',')+'\n'+reports.map(row=>fields.map(k=>quote(row[k])).join(',')).join('\n')+'\n'
  await Promise.all([writeFile(join(out,'resumen.json'),JSON.stringify(evidence,null,2)+'\n'),writeFile(join(out,'consultas.csv'),csv)])
  await db.close()
}
