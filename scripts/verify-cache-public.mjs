// Diagnóstico no bloqueante de producción, solo un grupo pequeño de lecturas públicas.
import { mkdir, writeFile, appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { assetsInProduction } from './verify-public-domain.mjs'

const base='https://www.zoototorilla.lat'
const out=process.env.CACHE_REPORT_DIR??'artifacts/cache/public'
const waitExpiry=process.env.CACHE_OBSERVE_EXPIRY==='1'
const fields=['x-vercel-cache','x-vercel-id','cache-control','age','date','content-encoding','content-type','etag','vary','x-release-sha','x-catalog-cache-policy']
const samples=[]
let total=0
async function bodyAtMost(response){
  if(!response.body)return ''
  const reader=response.body.getReader()
  const parts=[]
  let bytes=0
  try{
    while(true){
      const {done,value}=await reader.read()
      if(done)return Buffer.concat(parts,bytes).toString('utf8')
      bytes+=value.length
      if(bytes>4_000_000)throw Error('respuesta supera el límite de observación')
      parts.push(Buffer.from(value))
    }
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
async function get(label,path,keepText=false){
  if(++total>10)throw Error('límite de solicitudes')
  const u=new URL(path,base)
  if(u.origin!==base || !/^\/(?:$|api\/fauna$|assets\/[\w.-]+\.(?:js|css|woff2)$|[\w/-]+\.(?:webp|png|jpe?g|avif)$)/i.test(u.pathname) ||
    (u.search&&u.pathname+u.search!=='/api/fauna?refresh=1') || u.hash || u.username || u.password)throw Error('recurso fuera del alcance')
  const started=Date.now(), t=performance.now()
  try {
    const response=await fetch(u,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12_000),
      headers:{accept:'*/*','accept-encoding':'gzip, br'}})
    const headers=Object.fromEntries(fields.flatMap(name=>{
      const v=response.headers.get(name)
      return v===null?[]:[[name,v]]
    }))
    const text=keepText?await bodyAtMost(response):null
    if(!keepText)await response.body?.cancel()
    samples.push({label,path:u.pathname+u.search,at:new Date(started).toISOString(),http:response.status,ms:performance.now()-t,headers})
    return response.ok?text:null
  } catch(error){
    samples.push({label,path:u.pathname+u.search,at:new Date(started).toISOString(),
      outcome:'no observado',error:error.name,ms:performance.now()-t})
    return null
  }
}

await get('fauna-primera','/api/fauna')
await get('fauna-igual','/api/fauna')
const html=await get('html','/',true)
if(html){
  const {js,css,image}=assetsInProduction(html)
  if(js)await get('js-versionado',js)
  const stylesheet=css?await get('css-versionado',css,true):null
  let font=null
  for(const match of (stylesheet??'').matchAll(/url\(\s*["']?([^\s)"']+\.woff2)["']?\s*\)/gi)){
    const url=new URL(match[1],base+css)
    if(url.origin===base&&/^\/assets\/[\w.-]+\.woff2$/i.test(url.pathname)&&!url.search&&!url.hash){font=url.pathname;break}
  }
  if(font)await get('fuente-versionada',font)
  if(image)await get('imagen-del-html',image)
}
await get('fauna-refresh-unico','/api/fauna?refresh=1')
if(waitExpiry){
  await wait(65_000)
  await get('fauna-despues-de-65s','/api/fauna')
}
const environment=process.env.GITHUB_ACTIONS==='true'?'GitHub Actions; ubicación física no acreditada':'Laboratorio; puede atravesar proxy de salida'
const result={at:new Date().toISOString(),scope:'Solo GET públicos; no sesiones, cookies, purga, bypass de cabeceras ni cambios. No mide tráfico normal.',
  environment,base,observedCount:total,waitExpiry,samples,
  limitations:['Cada fila es una observación puntual. X-Vercel-Id no demuestra ubicación del cliente ni cobertura regional.',
    'Age y estados pueden variar con tráfico externo. Un intento tras 65 s no garantiza que la misma entrada haya expirado sin tráfico.',
    'En el borde se puede ocultar s-maxage en la cabecera enviada al cliente. El diagnóstico no prueba una purga ni el TTL transcurrido exacto.']}
const md=['# Tomas públicas de caché C11',result.at,environment,'',
  '| Muestra | Recurso | HTTP | Estado Vercel | Age (s) | Cache-Control | Política del origen | Revisión |','| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...samples.map(x=>'| '+[x.label,x.path,x.http??'—',x.headers?.['x-vercel-cache']??'—',x.headers?.age??'—',x.headers?.['cache-control']??'—',x.headers?.['x-catalog-cache-policy']??'—',x.headers?.['x-release-sha']??'—'].join(' | ')+' |'),
  '',...result.limitations.map(x=>'- '+x),''].join('\n')
const csv=['label,path,http,x-vercel-cache,age,ms,catalog-cache-policy,release-sha',...samples.map(x=>[x.label,x.path,x.http??'',x.headers?.['x-vercel-cache']??'',x.headers?.age??'',x.ms.toFixed(2),x.headers?.['x-catalog-cache-policy']??'',x.headers?.['x-release-sha']??''].join(',')),''].join('\n')
await mkdir(out,{recursive:true})
await Promise.all([
  writeFile(join(out,'cache-publico.json'),JSON.stringify(result,null,2)+'\n'),
  writeFile(join(out,'cache-publico.md'),md),
  writeFile(join(out,'cache-publico.csv'),csv),
])
if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'\n'+md)
console.log(md)
