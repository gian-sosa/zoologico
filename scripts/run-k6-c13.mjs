// Envoltura de laboratorio: no acepta host, URL o credenciales de usuario.
import assert from 'node:assert/strict'
import { spawn, execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { constants, createWriteStream } from 'node:fs'
import { mkdir, readFile, writeFile, appendFile, unlink, copyFile, lstat, mkdtemp, rm } from 'node:fs/promises'
import { release, totalmem, availableParallelism, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'
import { startLab } from './k6-lab-server.mjs'

const [profile, output, ...extra]=process.argv.slice(2)
const budget={
  smoke:[1,55], baseline:[5,95], load:[500,475], stress:[2000,635], spike:[500,160],
  soak:[50,970], 'soak-short':[50,235], ac05:[500,475], expansion:[2000,650],
  ...Object.fromEntries([1,5,50,100,250,500,1000,1500,2000].map(n=>['explore-'+n,[n,170]])),
}
assert.ok(!extra.length && Object.hasOwn(budget,profile) && output,'Uso: node scripts/run-k6-c13.mjs PERFIL CARPETA')
const [maxVus,maxSeconds]=budget[profile]
const nativeSummary=process.env.LAB_NATIVE_SUMMARY==='1'
const windowsPresentation=nativeSummary && process.platform==='win32'
const exec=promisify(execFile)
if(nativeSummary){
  assert.ok(maxVus<=1000,'El modo de presentación admite como máximo 1000 VU.')
  assert.ok(windowsPresentation || process.platform==='linux','El modo de presentación requiere Windows, WSL o Linux.')
  if(windowsPresentation){
    assert.ok((await windowsProcessInfo(process.pid))?.rssBytes>0,
      'No se puede monitorear la memoria en Windows. Usa WSL/Linux sin desactivar las protecciones.')
  }else{
    assert.ok(process.stdout.isTTY && process.env.TERM!=='dumb','El modo de presentación requiere una terminal interactiva.')
    assert.ok((await processInfo(process.pid))?.rssBytes>0 && await networkInfo(),
      'El modo de presentación requiere métricas de proceso y loopback de /proc.')
  }
}
const cacheEnabled=process.env.LAB_NO_CACHE!=='1'
const dataBudget=11_000_000_000
const limits={maxVus,maxSeconds,maxRequests:Math.min(700_000,maxVus*maxSeconds+100),maxBytes:dataBudget}
const dir=resolve(output)
if(nativeSummary && !windowsPresentation && process.env.C13_TTY_RECORDER!=='1'){
  // Wrap the runner, not k6: the runner still samples and stops the real k6 PID.
  const existing=await lstat(dir).catch(error=>{if(error.code!=='ENOENT')throw error})
  assert.ok(!existing,'EEXIST: usa una carpeta nueva para no sobrescribir evidencias.')
  const temporary=await mkdtemp(join(tmpdir(),'totorilla-c13-tty-'))
  const transcript=join(temporary,'terminal.log')
  try{
    const terminal=spawn('script',['-qefc','exec "$C13_NODE" "$C13_RUNNER" "$C13_PROFILE" "$C13_DIR"',transcript],{
      stdio:'inherit',
      env:{...process.env,SHELL:'/bin/sh',C13_TTY_RECORDER:'1',
        C13_NODE:process.execPath,C13_RUNNER:resolve(process.argv[1]),C13_PROFILE:profile,C13_DIR:dir},
    })
    const code=await new Promise((resolve,reject)=>{
      terminal.once('error',error=>reject(new Error('No se pudo ejecutar script de util-linux para registrar la consola.',{cause:error})))
      terminal.once('close',code=>resolve(code??1))
    })
    if(code===0 || await lstat(join(dir,'run.json')).then(()=>true,()=>false)){
      await copyFile(transcript,join(dir,'terminal-nativa.log'),constants.COPYFILE_EXCL)
    }
    process.exitCode=code
  }finally{
    await rm(temporary,{recursive:true,force:true})
  }
  process.exit(process.exitCode)
}
if(nativeSummary){
  // Never truncate previous results, even when the caller supplies an existing path.
  await mkdir(dirname(dir),{recursive:true})
  await mkdir(dir)
}else await mkdir(dir,{recursive:true})
const binary=process.env.K6_BINARY??'k6'
const env={PATH:process.env.PATH,LANG:'C.UTF-8',K6_NO_USAGE_REPORT:'true',GOMAXPROCS:'3'}
const {stdout:k6Version}=await exec(binary,['version'],{env,timeout:8000})
let commit=null
try{commit=(await exec('git',['rev-parse','HEAD'],{timeout:5000})).stdout.trim()}catch{/* sin historial */}
const secret=randomBytes(24).toString('hex')
const startedAt=new Date().toISOString()
const run={profile,startedAt,commit,k6:k6Version.trim(),maxVus,maxSeconds,limits,cacheEnabled,
  system:{os:process.platform,release:release(),arch:process.arch,cpusAvailable:availableParallelism(),totalMemoryBytes:totalmem(),
    generatorGomaxprocs:3,network:'loopback 127.0.0.1, generador y sistema comparten máquina; sin CDN/servicios reales'},
  fromOrigin:true,exitCode:null,recovery:null}
if(windowsPresentation)run.system.resourceSampling='Windows: working set y CPU por proceso; bytes HTTP en lab.usage y métricas de k6; sin /proc/net/dev.'
function sanitizeError(error){return (error?.message??String(error)).replaceAll(secret,'[efímero]').slice(0,250)}
async function windowsProcessInfo(pid){
  try {
    assert.ok(Number.isSafeInteger(pid) && pid>0)
    const shell=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
    const command=`$p=Get-Process -Id ${pid} -ErrorAction Stop; [pscustomobject]@{cpuSeconds=$p.CPU;rssBytes=$p.WorkingSet64} | ConvertTo-Json -Compress`
    const {stdout}=await exec(shell,['-NoLogo','-NoProfile','-NonInteractive','-Command',command],{timeout:1500,windowsHide:true})
    const sample=JSON.parse(stdout)
    if(Number.isFinite(sample.cpuSeconds) && sample.rssBytes>0)return sample
  }catch{/* La guarda del ejecutor detiene el ensayo si el proceso activo no se puede medir. */}
  return null
}
function showWindowsOutput(stream){
  if(!process.stdout.isTTY || Object.hasOwn(process.env,'NO_COLOR')){
    stream.pipe(process.stdout,{end:false})
    return
  }
  // k6 detects a pipe, so it writes its native summary without ANSI. Color only
  // the displayed copy; the original k6 bytes go unmodified to console.log.
  const lines=createInterface({input:stream,crlfDelay:Infinity})
  lines.on('line',line=>{
    const styled=line
      .replace(/^(\s*█?\s*)(THRESHOLDS|TOTAL RESULTS|HTTP|EXECUTION|NETWORK)(\s*)$/, '$1\x1b[1;36m$2\x1b[0m$3')
      .replace(/^([ \t]*)([✓✗])/,(_,indent,tick)=>indent+(tick==='✓'?'\x1b[32m':'\x1b[31m')+tick+'\x1b[0m')
    process.stdout.write(styled+'\n')
  })
}
async function processInfo(pid){
  try {
    const [st,status]=await Promise.all([readFile('/proc/'+pid+'/stat','utf8'),readFile('/proc/'+pid+'/status','utf8')])
    const fields=st.slice(st.lastIndexOf(') ')+2).split(' ')
    return {cpuTicks:Number(fields[11])+Number(fields[12]),rssBytes:1024*Number(/VmRSS:\s+(\d+)/.exec(status)?.[1]??0)}
  }catch{return null}
}
async function networkInfo(){
  try{
    const line=(await readFile('/proc/net/dev','utf8')).split('\n').find(x=>/^\s*lo:/.test(x))
    const values=line?.split(':')[1].trim().split(/\s+/).map(Number)
    return values?{loopbackRxBytes:values[0],loopbackTxBytes:values[8]}:null
  }catch{return null}
}
let lab, child, timer, stopper, blockingReason
const summaryPath=join(dir,'summary.json')
const bridge=join(dir,'.native-summary.jsonl')
let spacing=0
const resources=join(dir,'resources.jsonl')
await writeFile(resources,'')
const sample=async (force=false)=>{
  if(spacing&&!force)return
  spacing++
  try{
    const stats=lab?.stats()
    const probePid=child?.pid
    const alive=probePid && child.exitCode===null && child.signalCode===null
    const generator=probePid?(windowsPresentation?(alive?await windowsProcessInfo(probePid):null):await processInfo(probePid)):null
    const labInfo={...(windowsPresentation?{cpuSeconds:Object.values(process.cpuUsage()).reduce((a,b)=>a+b,0)/1_000_000,rssBytes:process.memoryUsage.rss()}:await processInfo(process.pid)),usage:stats??null}
    if(windowsPresentation && alive && child.exitCode===null && child.signalCode===null && !generator){
      blockingReason='no se pudo monitorear el proceso k6 en Windows'
      child.kill('SIGINT')
    }
    await appendFile(resources,JSON.stringify({at:new Date().toISOString(),elapsedSec:(Date.now()-Date.parse(startedAt))/1000,
      generator,lab:labInfo,system:await networkInfo()})+'\n')
    if(child && (stats?.externalBlocked>0 || (generator?.rssBytes??0)+(labInfo.rssBytes??0)>3_200_000_000 ||
       stats?.requests>maxVus*maxSeconds+100||stats?.bytes>dataBudget)){
      blockingReason='aislamiento o presupuesto de recursos excedido'
      child.kill('SIGINT')
    }
  } finally{spacing--}
}
try{
  lab=await startLab({secret,cacheEnabled,maxRequests:limits.maxRequests,maxBytes:limits.maxBytes})
  const labUrl=new URL(lab.origin)
  assert.equal(labUrl.hostname,'127.0.0.1')
  assert.equal(labUrl.protocol,'http:')
  assert.ok(labUrl.port && labUrl.pathname==='/')
  const request=(path)=>fetch(labUrl.origin+path,{headers:{'x-totorilla-lab':secret},redirect:'error',signal:AbortSignal.timeout(5000)})
  const before=await request('/__c13_lab')
  const meta=await before.json()
  assert.equal(meta.lab,'totorilla-c13-local')
  assert.match(meta.asset,/^\/assets\/[\w.-]+\.js$/)
  const fauna=await request('/api/fauna?refresh=1')
  const sampleData=await fauna.json()
  assert.equal(fauna.status,200)
  assert.ok(sampleData.species.some(x=>x.slug==='alpaca')&&sampleData.enclosures.length>0)
  run.preflight={lab:meta.lab,asset:meta.asset,species:sampleData.species.length,enclosures:sampleData.enclosures.length,externalBlocked:lab.stats().externalBlocked}
  assert.equal(run.preflight.externalBlocked,0)
  run.labBefore=lab.stats()
  await writeFile(join(dir,'run.json'),JSON.stringify(run,null,2)+'\n')
  const log=createWriteStream(join(dir,'console.log'),{mode:0o600})
  const presentationArgs=nativeSummary
    ? ['--summary-mode=compact','--log-format=json','--console-output',bridge]
    : ['--no-color']
  child=spawn(binary,['run',...presentationArgs,'--out','csv='+join(dir,'timeseries.csv.gz'),'tests/load/lab-c13.k6.js'],{
    env:{...env,LAB_PORT:labUrl.port,LAB_KEY:secret,LAB_PROFILE:profile,LAB_SUMMARY:summaryPath,
      ...(nativeSummary?{LAB_NATIVE_SUMMARY:'1'}:{})},
    stdio:['ignore',nativeSummary&&!windowsPresentation?'inherit':'pipe','pipe'],
  })
  child.stdout?.pipe(log,{end:false})
  child.stderr.pipe(log,{end:false})
  if(nativeSummary)child.stderr.pipe(process.stderr,{end:false})
  if(windowsPresentation)showWindowsOutput(child.stdout)
  timer=setInterval(()=>void sample().catch(()=>{}),2000)
  stopper=setTimeout(()=>{blockingReason='plazo máximo del ejecutor';child.kill('SIGINT')},maxSeconds*1000)
  let killTimer
  const result=await new Promise((resolve,reject)=>{
    child.once('error',reject)
    child.once('close',(code,signal)=>resolve({code,signal}))
    killTimer=setTimeout(()=>{if(child.exitCode===null)child.kill('SIGKILL')},(maxSeconds+8)*1000)
  })
  clearTimeout(killTimer)
  let summaryError
  if(nativeSummary){
    try{
      const records=(await readFile(bridge,'utf8')).trim().split('\n').map(line=>JSON.parse(line))
      const summaries=records.filter(record=>record.msg?.startsWith('C13_SUMMARY '))
      assert.equal(summaries.length,1,'No se recibió un resumen C13 único de k6.')
      const {report,plain}=JSON.parse(summaries[0].msg.slice('C13_SUMMARY '.length))
      assert.equal(JSON.parse(report).lab.profile,profile)
      await writeFile(summaryPath,report,{flag:'wx'})
      for(const record of records.filter(record=>record!==summaries[0]))log.write(JSON.stringify(record)+'\n')
      log.write(plain)
      await unlink(bridge)
    }catch{
      summaryError='No se pudo conservar el resumen JSON original de k6; revisar el registro de la corrida.'
      log.write(summaryError+'\n')
    }
  }
  await new Promise((resolve,reject)=>{log.once('error',reject);log.end(resolve)})
  run.exitCode=result.code??1
  if(summaryError){run.runnerError=summaryError;run.exitCode=run.exitCode||1}
  if(windowsPresentation && blockingReason)run.exitCode=run.exitCode||1
  if(windowsPresentation)await copyFile(join(dir,'console.log'),join(dir,'terminal-nativa.log'),constants.COPYFILE_EXCL)
  run.signal=result.signal
  run.stoppedBy=blockingReason??null
  run.labAfter=lab.stats()
  const recovered=await request('/api/fauna?refresh=1')
  run.recovery={http:recovered.status,species:(await recovered.json()).species.length}
  if(run.recovery.http!==200||run.labAfter.externalBlocked!==0)run.exitCode=run.exitCode||1
  await sample(true)
} catch(error){
  run.exitCode=run.exitCode||1
  run.runnerError=sanitizeError(error)
  console.error(run.runnerError)
} finally {
  clearTimeout(stopper); clearInterval(timer)
  await lab?.close()
  run.finishedAt=new Date().toISOString()
  await writeFile(join(dir,'run.json'),JSON.stringify(run,null,2)+'\n')
  console.log(JSON.stringify({profile,exitCode:run.exitCode,preflight:run.preflight,recovered:run.recovery,reason:run.stoppedBy??run.runnerError}))
}
process.exitCode=run.exitCode
