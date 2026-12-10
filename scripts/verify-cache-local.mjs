// C11: origen HTTP de la aplicación + repositorio sintético y caché compartida simulada.
// Todas las solicitudes quedan en loopback; no hay cliente Supabase ni red remota.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { createRouter } from '../server/app/router.mjs'
import { catalogController } from '../server/modules/catalog/presentation/catalog.mjs'

const out=process.env.CACHE_REPORT_DIR??'artifacts/cache/local'
const scope='HTTP Node en loopback; caché compartida simulada, repositorio sintético con 3 ms de espera y reloj lógico para TTL. No Vercel, RLS ni cliente real.'
const percentile=(x,q)=>x.toSorted((a,b)=>a-b)[Math.ceil(q*x.length)-1]
const freshMs=60_000
const entries=new Map()
const originKey = '__c11_catalogue'
const catalogue=(version,published=true)=>({ species:[
  {slug:'alpaca-lab',version,publication:published?'published':'draft'},
  {slug:'solo-administracion',version,publication:'draft'},
],enclosures:[] })
let clock=0, phase='', backend=0, repoReads=0, repoWrites=0, enabled=false, version=1, published=true
const handler=createRouter(new Map([['/api/fauna', catalogController(()=>({
  identity:{catalogAdmin:async()=>1},
  catalog:{
    async read(actor){repoReads++;await sleep(3);const data=catalogue(version,published);return actor?data:{...data,species:data.species.filter(x=>x.publication==='published')}},
    async change(body){repoWrites++;version++;published=body.published;return catalogue(version,published)},
  },
}))]]))
const app=createServer((req,res)=>{
  const key=originKey+req.url
  const eligible=enabled&&req.method==='GET'&&!req.headers.authorization&&!Object.hasOwn(req.headers,'cookie')&&req.url==='/api/fauna'
  const hit=eligible?entries.get(key):null
  if(hit&&clock<hit.expiry){
    res.setHeader('Content-Type','application/json')
    res.setHeader('Cache-Control',hit.control)
    res.setHeader('X-Lab-Cache','HIT')
    res.end(hit.body)
    return
  }
  backend++
  res.setHeader('X-Lab-Cache',eligible?'MISS':'BYPASS')
  res.status=code=>{res.statusCode=code;return res}
  res.json=value=>{
    const body=JSON.stringify(value)
    const control=String(res.getHeader('Cache-Control')??'')
    const ttl=/\bs-maxage=(\d+)\b/.exec(control)?.[1]
    if(eligible&&res.statusCode===200&&ttl&&!/\bno-store\b/.test(control))
      entries.set(key,{control,body,expiry:clock+Number(ttl)*1000})
    res.setHeader('Content-Type','application/json')
    res.end(body)
  }
  void handler(req,res).catch(()=>{res.statusCode=500;res.end('fixture failed')})
})
app.listen(0,'127.0.0.1')
await once(app,'listening')
const base='http://127.0.0.1:'+app.address().port
const checks=[]
const rows=[]
async function http(path='/api/fauna', options={}){
  const start=performance.now()
  const r=await fetch(base+path,{...options,redirect:'error',signal:AbortSignal.timeout(4500)})
  const body=await r.json()
  return {ms:performance.now()-start,status:r.status,state:r.headers.get('x-lab-cache'),control:r.headers.get('cache-control'),body}
}
async function measure(count, mode){
  entries.clear();clock=0;backend=0;repoReads=0;repoWrites=0
  enabled=mode!=='sin-cache';phase=mode
  const samples=[]
  for(let i=0;i<count;i++){
    if(mode==='expirada'&&i===Math.floor(count/2))clock+=freshMs
    const response=await http()
    assert.equal(response.status,200)
    assert.ok(response.body.species.every(s=>s.publication==='published'))
    samples.push(response)
  }
  const hit=samples.filter(x=>x.state==='HIT').length,miss=samples.filter(x=>x.state==='MISS').length
  const times=samples.map(x=>x.ms)
  assert.equal(repoReads,backend)
  if(mode==='fresca'){assert.equal(backend,1);assert.ok(hit/count>=.8)}
  if(mode==='expirada')assert.equal(backend,2)
  if(mode==='sin-cache')assert.equal(backend,count)
  return {count,mode,httpRequests:count,backendCalls:backend,repoReads,hit,miss,bypass:count-hit-miss,ratio:hit/count,
    originReduction:1-backend/count,p50:percentile(times,.5),p95:count>=20?percentile(times,.95):null,p99:count>=100?percentile(times,.99):null}
}
try {
  // Calentamiento de loopback/Undici, fuera de los contadores de cada escenario.
  await http()
  for(const n of [10,50,100])for(const mode of ['sin-cache','fresca','expirada'])rows.push(await measure(n,mode))
  entries.clear();clock=0;backend=0;repoReads=0;repoWrites=0;enabled=true;phase='actualizacion'
  const before=await http()
  assert.equal(before.body.species[0].version,1)
  const saved=await http('/api/fauna',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer laboratorio'},
    body:JSON.stringify({version:1,published:true})})
  assert.equal(saved.control,'no-store')
  const forced=await http('/api/fauna?refresh=1')
  const stale=await http()
  assert.equal(forced.control,'no-store')
  assert.equal(forced.body.species[0].version,2)
  assert.equal(stale.body.species[0].version,1,'refresh no purga la clave normal')
  clock=freshMs-1
  const beforeExpiry=await http()
  clock=freshMs
  const afterExpiry=await http()
  assert.equal(beforeExpiry.body.species[0].version,1)
  assert.equal(afterExpiry.body.species[0].version,2)
  assert.equal(afterExpiry.state,'MISS')
  checks.push({scenario:phase,elapsedSimulatedMs:freshMs,before:1,after:2,readForced:'BYPASS',originalAfterReadForced:'HIT (versión 1)',
    expired:'MISS (versión 2)',backendCalls:backend,repoReads,repoWrites})
  const admin=await http('/api/fauna?admin=1',{headers:{authorization:'Bearer laboratorio'}})
  const hasCookie=await http('/api/fauna',{headers:{cookie:'fixture=1'}})
  const publicAfter=await http()
  assert.equal(admin.control,'no-store')
  assert.equal(hasCookie.control,'no-store')
  assert.ok(admin.body.species.some(x=>x.publication==='draft'))
  assert.ok(publicAfter.body.species.every(x=>x.publication==='published'))
  checks.push({scenario:'aislamiento',admin:'BYPASS y no-store',cookie:'BYPASS y no-store',publicAfter:'HIT sin borradores',privateEntries:0})
  const report={scope,date:new Date().toISOString(),node:process.version,clock:'avanza a TTL sin dormir',rows,checks}
  await mkdir(out,{recursive:true})
  const keys=Object.keys(rows[0])
  await Promise.all([
    writeFile(join(out,'cache-local.json'),JSON.stringify(report,null,2)+'\n'),
    writeFile(join(out,'cache-local.csv'),keys.join(',')+'\n'+rows.map(x=>keys.map(k=>x[k]??'').join(',')).join('\n')+'\n'),
    writeFile(join(out,'cache-local.md'),[
      '# Caché C11: laboratorio',scope,'','| GET | Modo | HIT | Backend | Repositorio | p50 ms | p95 ms | p99 ms |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
      ...rows.map(x=>'| '+[x.count,x.mode,x.hit,x.backendCalls,x.repoReads,x.p50.toFixed(2),x.p95?.toFixed(2)??'—',x.p99?.toFixed(2)??'—'].join(' | ')+' |'),
      '', 'No usar esta tasa ni esta latencia como indicador productivo. El reloj de expiración es controlado y las latencias son de red local. No se conservan cabeceras privadas.','',
    ].join('\n')),
  ])
  console.table(rows)
}finally{await new Promise(resolve=>app.close(resolve))}
