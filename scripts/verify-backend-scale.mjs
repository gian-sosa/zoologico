// C8-CA4: solamente servidor efímero 127.0.0.1, nunca acepta una URL de destino.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdir, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { createBackend } from '../server/app/bootstrap.mjs'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'

const output = process.env.SCALE_OUTPUT || 'artifacts/scale'
const smoke = process.env.SCALE_SMOKE === '1'
const { species, enclosures } = seedCatalog
const catalog = { species:species.slice(0,8), enclosures:enclosures.slice(0,12) }
const privateOnly = { slug:'borrador-sintetico', publication:'draft' }
let rpcCalls=0, active=0, peak=0, mode='normal'
const domain = (process.env.VITE_ADMIN_EMAIL_DOMAIN || 'unsch.edu.pe').trim().toLowerCase()
const { handle } = createBackend({ client: () => ({
  async rpc(name, args) {
    assert.equal(name,'zoo_catalog_read')
    rpcCalls++; active++; peak=Math.max(active,peak)
    try {
      if(mode==='timeout') {
        // Simula un error de timeout devuelto por el adaptador; no impone un deadline productivo.
        await sleep(25)
        return {error:{status:504, message:'Tiempo de espera agotado.'}}
      }
      await sleep(8)
      if(mode==='failure') return {error:{code:'PGRST202'}}
      return {data:{ ...catalog, species:args.p_admin?[...catalog.species,privateOnly]:catalog.species }}
    } finally { active-- }
  },
  auth:{ async getUser(token) {
    await sleep(3)
    const user = token==='staff-fixture'?{id:'staff-fixture',email:'staff@'+domain}:
      token==='visitor-fixture'?{id:token,is_anonymous:true}:null
    return { data:{user},error:!user }
  } },
  from(table) {
    assert.equal(table,'photo_admins')
    return { select() { return { eq(_field, id) { return { in() { return { async maybeSingle() {
      await sleep(4)
      return {data:id==='staff-fixture'?{user_id:id,role:'administrador_zoologico'}:null}
    } } } } } } } }
  },
}) })
const server=createServer((req,res)=>{
  res.status=code=>{res.statusCode=code;return res}
  res.json=value=>{res.setHeader('content-type','application/json');return res.end(JSON.stringify(value))}
  void handle(req,res).catch(()=>{ if(!res.headersSent) res.status(500).json({error:'Fallo en el laboratorio'}); else res.end() })
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const scenarios = {
  public:{path:'/api/index?__route=fauna',status:200,cache:'public, max-age=0, s-maxage=60'},
  refresh:{path:'/api/fauna?refresh=1',status:200,cache:'no-store'},
  staff:{path:'/api/fauna?admin=1',authorization:'Bearer staff-fixture',status:200,cache:'no-store',private:true},
  visitor:{path:'/api/fauna?admin=1',authorization:'Bearer visitor-fixture',status:403,cache:'no-store'},
  unauthenticated:{path:'/api/fauna?admin=1',status:401,cache:'no-store'},
  failure:{path:'/api/fauna',status:503,cache:'no-store'},
  timeout:{path:'/api/fauna?refresh=1',status:504,cache:'no-store'},
}
const percentile=(values,q)=>values.toSorted((a,b)=>a-b)[Math.ceil(q*values.length)-1]
async function request(key) {
  const spec=scenarios[key]
  const t=performance.now()
  try {
    const res=await fetch(origin+spec.path,{redirect:'error',signal:AbortSignal.timeout(5000),
      headers:spec.authorization?{Authorization:spec.authorization}:undefined})
    const body=await res.json()
    const hasPrivate=body.species?.some(record=>record.slug===privateOnly.slug)??false
    const valid = res.status===spec.status && res.headers.get('cache-control')===spec.cache &&
      hasPrivate===!!spec.private && (res.status===200?body.species?.length===catalog.species.length+(spec.private?1:0) &&
        body.enclosures?.length===catalog.enclosures.length:typeof body.error==='string' && !body.species)
    return { key,ms:performance.now()-t,status:res.status,valid,technicalFailure:res.status>=500 }
  } catch {
    return { key,ms:performance.now()-t,status:0,valid:false,technicalFailure:true }
  }
}
const evidence={ method:'HTTP Node real por loopback, origen directo sin CDN, SDK/DB sustituidos en el puerto con retardos definidos; generador y servidor comparten proceso. Oleadas fijas, no VU sostenidos.',
  node:process.version,parallelism:availableParallelism(),waves:[],faults:[] }
const loop=monitorEventLoopDelay({resolution:10})
try {
  for(let i=0;i<5;i++) await request('public')
  for(const concurrency of smoke?[12]:[10,25,50,100]) {
    peak=0
    const previous=rpcCalls
    const rss=process.memoryUsage.rss()
    const cpu=process.cpuUsage()
    loop.reset(); loop.enable()
    const started=performance.now()
    const responses=[]
    const patterns=['public','refresh','staff','visitor','unauthenticated','public','public','public']
    for(let i=0;i<(smoke?2:5);i++) {
      responses.push(...await Promise.all(Array.from({length:concurrency},(_,idx)=>request(patterns[idx%patterns.length]))))
      await sleep(15)
    }
    const elapsed=performance.now()-started
    loop.disable()
    const ms=responses.map(r=>r.ms), total=responses.length, used=process.cpuUsage(cpu)
    const row={concurrency,completed:total,statuses:Object.fromEntries([0,200,401,403,500].map(s=>[s,responses.filter(r=>r.status===s).length])),
      originRpcCalls:rpcCalls-previous,peakSimultaneousRpc:peak,p50:percentile(ms,.5),p95:percentile(ms,.95),p99:percentile(ms,.99),
      requestsPerSecond:1000*total/elapsed,technicalErrorRate:responses.filter(r=>r.technicalFailure).length/total,
      checkRate:responses.filter(r=>r.valid).length/total,rssStartBytes:rss,rssEndBytes:process.memoryUsage.rss(),
      cpuMs:(used.user+used.system)/1000,eventLoopP95Ms:loop.percentile(95)/1e6}
    evidence.waves.push(row)
    assert.equal(row.checkRate,1,'Contrato, permisos y aislamiento entre sesiones concurrentes')
    assert.ok(peak>1,'El doble debe recibir lecturas simultáneas')
  }
  for(const kind of ['failure','timeout']) {
    mode=kind
    const induced=await Promise.all(Array.from({length:8},()=>request(kind)))
    mode='normal'
    const recovered=await request('public')
    evidence.faults.push({kind,induced,recovered})
    assert.ok(induced.every(r=>r.valid)&&recovered.valid)
  }
} finally {
  loop.disable()
  await new Promise(resolve=>server.close(resolve))
  await mkdir(output,{recursive:true})
  await writeFile(join(output,'backend.json'),JSON.stringify(evidence,null,2)+'\n')
  console.table(evidence.waves)
}
