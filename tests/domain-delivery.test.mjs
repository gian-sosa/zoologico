import test from 'node:test'
import assert from 'node:assert/strict'
import { dnsQuestion, parseDnsPacket } from '../scripts/domain-doh.mjs'
import { assetsInProduction, followPublic } from '../scripts/verify-public-domain.mjs'

const qa='http://zoototorilla.lat/fauna/alpaca?evidencia=c10'
const qt='https://www.zoototorilla.lat/fauna/alpaca?evidencia=c10'

const hop=(status,location)=>({response:new Response(null,{status,headers:location?{location}:{}}),meta:{status}})
test('C10: registra cada 308, preserva ruta y consulta',async()=>{
  let attempts=0
  const traces=await followPublic(qa,async url=>++attempts===1?hop(308,qt):hop(200))
  assert.equal(traces.final,qt)
  assert.deepEqual(traces.hops.map(x=>x.status),[308,200])
})
test('C10: rechaza bucles, downgrade y destinos fuera del sitio sin solicitarlos',async()=>{
  await assert.rejects(followPublic(qt,async()=>hop(308,qt)),/Bucle/)
  await assert.rejects(followPublic(qt,async()=>hop(308,qa)),/insegura/)
  let attempts=0
  await assert.rejects(followPublic(qt,async()=>{
    attempts++
    return hop(308,'https://example.test/')
  }),/perímetro/)
  assert.equal(attempts,1)
})
test('C10: conserva solo referencias del HTML real y excluye terceros y esquemas arbitrarios',()=>{
  const html='<meta property="og:image" content="https://www.zoototorilla.lat/home/entrada.webp">'+
    '<script src="https://example.test/assets/fake.js" type="module"></script>'+
    '<script src="/assets/index-Good.js" type="module"></script>'+
    '<link href="/assets/style-Test.css" rel="stylesheet"><link rel="canonical" href="https://www.zoototorilla.lat/">'+
    '<script src="https://www.zoototorilla.lat:8000/assets/fake.js" type="module"></script>'
  assert.deepEqual(assetsInProduction(html),{js:'/assets/index-Good.js',css:'/assets/style-Test.css',
    image:'/home/entrada.webp',canonical:'https://www.zoototorilla.lat/'})
  assert.equal(assetsInProduction('<script type="module" src="/api/fauna"></script>').js,null)
})
test('C10: decodifica A con compresión de nombre, TTL y bandera autenticada',()=>{
  const {id,packet}=dnsQuestion('zoototorilla.lat','A',4)
  const reply=Buffer.from(packet)
  reply.writeUInt16BE(0x81a0,2);reply.writeUInt16BE(1,6)
  const rr=Buffer.from([0xc0,12,0,1,0,1,0,0,1,44,0,4,216,198,79,1])
  assert.deepEqual(parseDnsPacket(Buffer.concat([reply,rr]),{id,name:'zoototorilla.lat',type:'A'}),
    {rcode:0,authenticatedData:true,records:[{name:'zoototorilla.lat',type:'A',ttl:300,data:'216.198.79.1',section:'answer'}]})
  assert.throws(()=>parseDnsPacket(Buffer.concat([reply,rr.subarray(0,-1)]),{id,name:'zoototorilla.lat',type:'A'}),/incompleto/)
  assert.throws(()=>parseDnsPacket(reply,{id:9,name:'zoototorilla.lat',type:'A'}),/no corresponde/)
})
