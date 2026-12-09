import { createHash } from 'node:crypto'
import { mkdir, writeFile, appendFile } from 'node:fs/promises'
import { connect } from 'node:tls'
import { pathToFileURL } from 'node:url'
import { resolvers, resolveDoh } from './domain-doh.mjs'

const apex='zoototorilla.lat'
const www='www.'+apex
const can='https://'+www
const allowedHosts=new Set([apex,www])
const redirectStatus=new Set([301,302,303,307,308])
const permanentStatus=new Set([301,308])
const fields=['content-type','content-length','content-encoding','cache-control','age','server','x-vercel-id','x-vercel-cache',
  'cf-ray','cf-cache-status','x-release-sha','strict-transport-security','content-security-policy',
  'content-security-policy-report-only','x-content-type-options','referrer-policy','x-frame-options','permissions-policy']
const acceptableSha=/^[0-9a-f]{40}$/i

function projectUrl(input,base) {
  const url=new URL(input,base)
  if(!allowedHosts.has(url.hostname)||!['http:','https:'].includes(url.protocol)||url.port||url.username||url.password||url.hash)
    throw Error('Destino fuera del perímetro público del proyecto')
  return url
}
export async function followPublic(url,read) {
  const seen=new Set(), hops=[]
  let next=projectUrl(url)
  for(let i=0;i<4;i++){
    if(seen.has(next.href))throw Error('Bucle de redirección')
    seen.add(next.href)
    const {response,meta}=await read(next)
    hops.push(meta)
    if(!redirectStatus.has(response.status))return {hops,final:next.href}
    const location=response.headers.get('location')
    if(!location)throw Error('Redirección sin destino')
    next=projectUrl(location,next)
    if(next.protocol!=='https:')throw Error('Redirección insegura')
    meta.location=next.href
    await response.body?.cancel()
  }
  throw Error('Cadena mayor al límite')
}

const attributes=tag=>Object.fromEntries([...tag.matchAll(/\b([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)]
  .map(([,name,a,b,c])=>[name.toLowerCase(),a??b??c]))
export function assetsInProduction(html) {
  const scripts=[], styles=[], images=[]
  let canonical=null
  for(const tag of html.match(/<(script|link|meta|img)\b[^>]*>/gi)??[]){
    const a=attributes(tag)
    if(a.rel==='canonical'&&a.href)canonical=a.href
    let kind,value
    if(/^<script/i.test(tag)&&a.type==='module'&&a.src){kind=scripts;value=a.src}
    if(a.rel==='stylesheet'&&a.href){kind=styles;value=a.href}
    if(a.property==='og:image'&&a.content){kind=images;value=a.content}
    if(!kind)continue
    try{
      const u=projectUrl(value,can)
      if(u.origin!==can||u.search)continue
      if(kind===scripts&&!/^\/assets\/[\w.-]+\.js$/.test(u.pathname))continue
      if(kind===styles&&!/^\/assets\/[\w.-]+\.css$/.test(u.pathname))continue
      if(kind===images&&!/^\/[\w/-]+\.(webp|png|jpe?g|avif)$/i.test(u.pathname))continue
      kind.push(u.pathname)
    }catch{ /* No contactar orígenes o valores provenientes de texto no confiable. */ }
  }
  return {js:scripts[0]??null,css:styles[0]??null,image:images[0]??null,canonical}
}

export function probeTls(host) {
  if(!allowedHosts.has(host))throw Error('Subdominio no admitido')
  return new Promise(resolve=>{
    const socket=connect({host,port:443,servername:host,rejectUnauthorized:true})
    let finished=false
    const done=info=>{
      if(finished)return
      finished=true;socket.destroy();resolve({host,...info})
    }
    socket.setTimeout(6000,()=>done({ok:null,reason:'timeout TCP/TLS'}))
    socket.on('error',error=>{
      const verificationError=/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|UNABLE_TO_GET_ISSUER/.test(error.code??'')
      done({ok:verificationError?false:null,reason:error.code??'conexión TLS no disponible'})
    })
    socket.once('close',()=>done({ok:null,reason:'Conexión cerrada sin certificado'}))
    socket.once('secureConnect',()=>{
      const cert=socket.getPeerCertificate(true)
      const names=cert.subjectaltname??''
      // El certificado de una pasarela de inspección no representa el edge original.
      if(/openai|mitmproxy/i.test([cert.issuer?.O,cert.issuer?.CN].join(' '))){
        done({ok:null,reason:'Intercepción TLS: certificado del intermediario no es evidencia del origen'})
        return
      }
      const chain=[], fingerprints=new Set()
      for(let c=cert;c&&c.fingerprint256&&!fingerprints.has(c.fingerprint256)&&chain.length<8;c=c.issuerCertificate){
        fingerprints.add(c.fingerprint256)
        chain.push({subject:c.subject?.CN??null,issuer:c.issuer?.CN??null,fingerprint256:c.fingerprint256})
      }
      done({ok:socket.authorized,protocol:socket.getProtocol(),issuer:cert.issuer,subject:cert.subject?.CN,
        notBefore:cert.valid_from,notAfter:cert.valid_to,san:names,chain})
    })
  })
}

async function readBody(response,max=4*1024*1024) {
  if(!response.body)return Buffer.alloc(0)
  const reader=response.body.getReader()
  let n=0
  const items=[]
  try{
    while(true){
      const {value,done}=await reader.read()
      if(done)break
      n+=value.byteLength
      if(n>max)throw Error('Límite de respuesta excedido')
      items.push(Buffer.from(value))
    }
    return Buffer.concat(items,n)
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}

async function pool(items,width,fn) {
  const results=Array(items.length)
  let n=0
  await Promise.all(Array.from({length:width},async()=>{
    for(let i=n++;i<items.length;i=n++)results[i]=await fn(items[i])
  }))
  return results
}

export async function verifyPublicDomain({fetchImpl=fetch,tlsProbe=probeTls,sha=process.env.GITHUB_SHA??null}={}) {
  const report={at:new Date().toISOString(),observedFrom:process.env.GITHUB_ACTIONS==='true'?'GitHub Actions, ubicación del cliente no acreditada':'un entorno de laboratorio, ubicación del cliente no acreditada',
    apex,canonicalOrigin:can,checkerSha:acceptableSha.test(sha)?sha:null,observedReleaseSha:null,checks:[],http:[],dns:[],tls:[]}
  const check=(id,status,details={})=>report.checks.push({id,...details,status})
  let requests=0
  const read=async (input)=>{
    const url=projectUrl(input)
    if(++requests>26)throw Error('Presupuesto de HTTP agotado')
    const response=await fetchImpl(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(7500),
      headers:{accept:'*/*','accept-encoding':'gzip, br'}})
    const meta={url:url.href,status:response.status,headers:Object.fromEntries(fields.flatMap(k=>{
      const v=response.headers.get(k)
      return v===null?[]:[[k,v]]
    }))}
    report.http.push(meta)
    if(response.status===429||response.status>=500){
      await response.body?.cancel()
      throw Error('HTTP transitorio '+response.status)
    }
    return {response,meta}
  }
  const test=async(id,fn)=>{
    try{await fn()}catch(error){
      const transient=/fetch failed|timeout|transitorio|TimeoutError|aborted/i.test(error.message)
      check(id,transient?'partial':'fail',{reason:transient?'Red/timeout o respuesta transitoria; reintentar por separado.':error.message})
    }
  }
  const dnsPlan=Object.entries(resolvers).flatMap(([resolver,url])=>[
    [apex,'NS'],[apex,'A'],[apex,'AAAA'],[apex,'CAA'],[apex,'DS'],[www,'CNAME'],[www,'A'],[www,'AAAA'],[www,'CAA']
  ].map(([host,type])=>({resolver,url,host,type})))
  const dnsPromise=pool(dnsPlan,6,async({resolver,url,host,type})=>{
    try{return {resolver,host,type,...await resolveDoh(fetchImpl,url,host,type)}}
    catch(error){return {resolver,host,type,error:error.message}}
  })
  const tlsPromise=Promise.all([apex,www].map(tlsProbe))
  for(const scheme of ['http','https'])for(const host of [apex,www]){
    const id=`redirect-${scheme}-${host}`
    await test(id,async()=>{
      const path='/fauna/alpaca?evidencia=c10'
      const {hops,final}=await followPublic(`${scheme}://${host}${path}`,async url=>{
        const result=await read(url)
        if(!redirectStatus.has(result.response.status))await result.response.body?.cancel()
        return result
      })
      const last=hops.at(-1)
      const ok=final===can+path&&last.status===200&&hops.slice(0,-1).every(h=>permanentStatus.has(h.status))
      check(id,ok?'pass':'fail',{hops,final})
    })
  }
  let assets
  for(const path of ['/','/explorar','/entradas','/fauna/alpaca','/animales/alpaca']){
    const id='public '+path
    await test(id,async()=>{
      const {hops,final}=await followPublic(can+path,async url=>{
        const {response,meta}=await read(url)
        if(!redirectStatus.has(response.status)&&/text\/html/i.test(meta.headers['content-type']||'')){
          const bytes=await readBody(response,512*1024)
          meta.bodyDecodedBytes=bytes.length
          const doc=bytes.toString('utf8')
          meta.reactRoot=/\bid=["']root["']/i.test(doc)
          if(path==='/')assets=assetsInProduction(doc)
        }else await response.body?.cancel()
        return {response,meta}
      })
      const last=hops.at(-1)
      check(id,last.status===200&&last.reactRoot?'pass':'fail',{final,httpStatus:last.status,detail:path.startsWith('/animales/')?'React enruta alias de cliente; la redirección real de SPA se comprueba por separado.':null})
    })
  }
  check('canonical en HTML de Inicio',!assets?'partial':assets.canonical===can+'/'?'pass':'fail',{value:assets?.canonical??null})
  for(const [kind,expected] of [['js',/javascript|ecmascript/i],['css',/text\/css/i],['image',/^image\//i]]){
    const id='asset '+kind
    await test(id,async()=>{
      if(!assets?.[kind]){check(id,assets?'fail':'partial',{reason:'No se identificó referencia válida en el HTML'});return}
      const {response,meta}=await read(can+assets[kind])
      const bytes=await readBody(response)
      meta.bodyDecodedBytes=bytes.length
      meta.reportedEncodedLength=meta.headers['content-length']?Number(meta.headers['content-length']):null
      meta.sha256=createHash('sha256').update(bytes).digest('hex')
      const type=expected.test(meta.headers['content-type']??'')
      check(id,response.status===200&&type&&bytes.length>0?'pass':'fail',{path:assets[kind],
        vercelEdge:!!meta.headers['x-vercel-id'],cache:meta.headers['x-vercel-cache']??null})
    })
  }
  for(const path of ['/api/fauna','/api/claims','/_vercel/insights/script.js','/_vercel/speed-insights/script.js']){
    await test('public '+path,async()=>{
      const {response,meta}=await read(can+path)
      const bytes=await readBody(response)
      const api=path.startsWith('/api/')
      let data
      if(api&&/^application\/json/i.test(meta.headers['content-type']??''))data=JSON.parse(bytes.toString('utf8'))
      if(path==='/api/fauna'&&acceptableSha.test(meta.headers['x-release-sha']))report.observedReleaseSha=meta.headers['x-release-sha']
      const found=path==='/api/fauna'?Array.isArray(data?.species)&&Array.isArray(data?.enclosures)&&data.species.some(item=>item.slug==='alpaca'):
        path==='/api/claims'?typeof data?.ready==='boolean':/javascript/i.test(meta.headers['content-type']??'')&&bytes.length>0
      check('public '+path,response.status===200&&found?'pass':'fail',
        path==='/api/fauna'?{species:data?.species?.length??null,enclosures:data?.enclosures?.length??null}:path==='/api/claims'?{ready:data?.ready??null}:{bytes:bytes.length})
    })
  }
  const home=report.http.find(x=>x.url===can+'/'&&x.status===200)
  const sec=home?.headers??{}
  const required=['strict-transport-security','content-security-policy','x-content-type-options','referrer-policy']
  check('cabeceras HTTPS',required.every(k=>sec[k])?'pass':'partial',{present:required.filter(k=>sec[k]),missing:required.filter(k=>!sec[k])})
  report.dns=await dnsPromise
  for(const name of Object.keys(resolvers)){
    const subset=report.dns.filter(x=>x.resolver===name)
    const find=(host,type)=>subset.find(i=>i.host===host&&i.type===type)
    const path=[find(apex,'NS'),find(apex,'A'),find(www,'CNAME')]
    const ok=path.every((i,p)=>i?.rcode===0&&i.records.some(rr=>rr.section==='answer'&&rr.type===['NS','A','CNAME'][p]))
    check('DNS '+name,ok?'pass':'partial',{queries:subset.length,errors:subset.filter(x=>x.error||x.rcode!==0).length})
  }
  for(const [host,type] of [[apex,'NS'],[apex,'A'],[www,'CNAME']]){
    const successful=report.dns.filter(x=>x.host===host&&x.type===type&&x.rcode===0)
      .map(x=>x.records.filter(r=>r.section==='answer'&&r.type===type).map(r=>r.data).toSorted().join(','))
      .filter(Boolean)
    check('consenso DNS '+host+' '+type,successful.length<2?'partial':new Set(successful).size===1?'pass':'fail',
      {resolverCount:successful.length,distinctAnswers:[...new Set(successful)]})
  }
  report.tls=await tlsPromise
  for(const value of report.tls)check('TLS '+value.host,value.ok===true?'pass':value.ok===false?'fail':'partial',{reason:value.reason??null})
  report.httpRequests=requests
  report.dnsRequests=dnsPlan.length
  report.limitations=['Solo GET, un punto observador por ejecución y sin login/envíos ni cambios remotos.',
    'Longitud codificada declarada por cabecera, si existe; tamaño del cuerpo decodificado no equivale a bytes de red.',
    'Canónicas de rutas React, QR y contenido mixto necesitan verificación separada de navegador.',
    'Un HIT/MISS y las etiquetas de borde no estiman ratios ni disponibilidad global.']
  return report
}

export function markdown(r) {
  const lines=['# Verificación pública: dominio, DNS y CDN','',`Fecha UTC: ${r.at}`,`Punto: ${r.observedFrom}`,
    `Dominio principal: ${r.canonicalOrigin}`,`Revisión publicada observada: ${r.observedReleaseSha??'no retenida'}`,
    `Commit de la comprobación: ${r.checkerSha??'no indicado'}`,'','| Comprobación | Resultado |','| --- | --- |',
    ...r.checks.map(x=>`| ${x.id} | ${x.status} |`),'','Restricciones:',...r.limitations.map(x=>'- '+x),'']
  return lines.join('\n')
}

async function main(){
  const r=await verifyPublicDomain({sha:process.env.DOMAIN_CHECK_SHA??process.env.GITHUB_SHA})
  const out=process.env.DOMAIN_REPORT_DIR??'artifacts/domain'
  await mkdir(out,{recursive:true})
  await Promise.all([writeFile(out+'/dominio.json',JSON.stringify(r,null,2)+'\n'),writeFile(out+'/dominio.md',markdown(r))])
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,markdown(r))
  console.table(r.checks.map(({id,status,reason})=>({id,status,...reason?{reason}:{}})))
  // El diagnóstico adicional no sustituye al smoke de publicación ni bloquea promociones por red externa.
  if(process.env.DOMAIN_STRICT==='1'&&r.checks.some(x=>x.status==='fail'))process.exitCode=1
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
