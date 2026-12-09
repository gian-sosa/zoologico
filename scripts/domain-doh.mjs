// Paquetes RFC 8484 acotados para lecturas públicas; sin acceso a datos de la aplicación.
import { randomInt } from 'node:crypto'

const codes = { A:1, NS:2, CNAME:5, AAAA:28, DS:43, CAA:257 }
export const resolvers = {
  Cloudflare:'https://cloudflare-dns.com/dns-query',
  Google:'https://dns.google/dns-query',
  Quad9:'https://dns.quad9.net/dns-query',
}

export function dnsQuestion(name,type,id=randomInt(0,65536)) {
  if(!Object.hasOwn(codes,type) || !/^[a-z0-9.-]{1,253}$/i.test(name)) throw Error('Consulta DNS no admitida')
  const head=Buffer.alloc(12)
  head.writeUInt16BE(id,0);head.writeUInt16BE(0x0100,2);head.writeUInt16BE(1,4)
  const labels=name.toLowerCase().replace(/\.$/,'').split('.').flatMap(part=>{
    if(!part.length||part.length>63) throw Error('Nombre DNS inválido')
    return [Buffer.from([part.length]),Buffer.from(part,'ascii')]
  })
  const tail=Buffer.alloc(5);tail.writeUInt16BE(codes[type],1);tail.writeUInt16BE(1,3)
  return {id,packet:Buffer.concat([head,...labels,tail])}
}

function readName(buf,pos) {
  const labels=[]
  let end=0, seen=new Set()
  for(let i=0;i<130;i++){
    if(pos>=buf.length || seen.has(pos)) throw Error('Nombre DNS inválido')
    seen.add(pos)
    const len=buf[pos++]
    if(!len)return {name:labels.join('.').toLowerCase(),next:end||pos}
    if((len&0xc0)===0xc0){
      if(pos>=buf.length)throw Error('Puntero DNS inválido')
      const offset=((len&63)<<8)|buf[pos++]
      end ||= pos; pos=offset
    } else {
      if(len>63 || pos+len>buf.length)throw Error('Etiqueta DNS inválida')
      labels.push(buf.toString('ascii',pos,pos+len));pos+=len
    }
  }
  throw Error('Nombre DNS excede límite')
}

export function parseDnsPacket(buf,question) {
  if(buf.length<12 || buf.readUInt16BE(0)!==question.id)throw Error('Respuesta DNS no corresponde a la consulta')
  const flags=buf.readUInt16BE(2)
  if(!(flags&0x8000) || (flags&0x0200))throw Error('Respuesta DNS incompleta')
  const q=readName(buf,12)
  if(buf.readUInt16BE(4)!==1||q.name!==question.name||buf.readUInt16BE(q.next)!==codes[question.type])throw Error('Pregunta DNS no corresponde')
  let offset=q.next+4
  const counts=[buf.readUInt16BE(6),buf.readUInt16BE(8)]
  if(counts[0]+counts[1]>100)throw Error('Respuesta DNS excede límite')
  const records=[]
  for(const [sec,count] of counts.entries()) for(let i=0;i<count;i++){
    const {name,next}=readName(buf,offset)
    const code=buf.readUInt16BE(next),cl=buf.readUInt16BE(next+2),ttl=buf.readUInt32BE(next+4),len=buf.readUInt16BE(next+8)
    const start=next+10
    offset=start+len
    if(offset>buf.length)throw Error('Registro DNS incompleto')
    if(cl!==1)continue
    let data
    const type=Object.keys(codes).find(t=>codes[t]===code)
    if(type==='A'&&len===4)data=Array.from(buf.subarray(start,offset)).join('.')
    else if(type==='AAAA'&&len===16)data=Array.from({length:8},(_,i)=>buf.readUInt16BE(start+2*i).toString(16)).join(':')
    else if(type==='NS'||type==='CNAME')data=readName(buf,start).name
    else if(type==='DS'&&len>=4)data={keyTag:buf.readUInt16BE(start),algorithm:buf[start+2],digestType:buf[start+3]}
    else if(type==='CAA'&&len>=2&&buf[start+1]+2<=len)data={flags:buf[start],tag:buf.toString('ascii',start+2,start+2+buf[start+1]),value:buf.toString('ascii',start+2+buf[start+1],offset)}
    if(data!==undefined)records.push({name,type,ttl,data,section:sec===0?'answer':'authority'})
  }
  return {rcode:flags&15,authenticatedData:!!(flags&0x0020),records}
}

export async function resolveDoh(fetchImpl, endpoint, name, type) {
  const {id,packet}=dnsQuestion(name,type)
  const url=new URL(endpoint)
  url.searchParams.set('dns',packet.toString('base64url'))
  const response=await fetchImpl(url,{redirect:'error',headers:{accept:'application/dns-message'},signal:AbortSignal.timeout(6000)})
  if(!response.ok || !/application\/dns-message/i.test(response.headers.get('content-type')||''))throw Error('DoH: respuesta HTTP '+response.status+' no utilizable')
  return parseDnsPacket(Buffer.from(await response.arrayBuffer()),{id,name,type})
}
