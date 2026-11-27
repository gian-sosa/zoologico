import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { backend } from './app/bootstrap.mjs'
const handler = backend.routes.get('/api/fauna')
const media = backend.routes.get('/api/fauna-media')
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import sharp from 'sharp'
import { catalogController } from './modules/catalog/presentation/catalog.mjs'

async function request(run,method='GET',body,authorization='Bearer fixture',contentType='application/json') {
  const req=Readable.from(body?[Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body))]:[])
  req.method=method;req.url='/api/fauna';req.headers={'content-type':contentType,authorization}
  const res={statusCode:200,body:null,headers:{},setHeader(key,value){this.headers[key]=value},status(value){this.statusCode=value;return this},json(value){this.body=value;return this}}
  await run(req,res);return res
}
async function fixture(run,options={}) {
  const oldFetch=globalThis.fetch
  const old={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SERVICE_ROLE_KEY}
  process.env.SUPABASE_URL='https://fixture.supabase.co';process.env.SUPABASE_SERVICE_ROLE_KEY='fixture-private-not-real'
  const calls=[]
  globalThis.fetch=async(url,init)=>{
    const path=new URL(url).pathname;calls.push({path,init})
    if(path.endsWith('/user'))return Response.json({id:'11111111-1111-4111-8111-111111111111',email:options.email??'staff@unsch.edu.pe',is_anonymous:!!options.anonymous})
    if(path.endsWith('/photo_admins'))return Response.json(options.nonMember?null:{user_id:'11111111-1111-4111-8111-111111111111'})
    if(path.endsWith('/zoo_catalog_change'))return options.conflict?Response.json({code:'40001'},{status:409}):new Response(null,{status:204})
    if(path.endsWith('/zoo_catalog_read'))return Response.json(seedCatalog)
    if(path.startsWith('/storage/v1/object/species-media/'))return Response.json({Key:path})
    throw new Error('Unexpected endpoint '+path)
  }
  try{await run(calls)}finally{globalThis.fetch=oldFetch;if(old.url===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=old.url;if(old.key===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=old.key}
}
test('CMS API: público solo solicita catálogo publicado; ninguna credencial en la respuesta',async()=>{
  await fixture(async calls=>{const result=await request(handler);assert.equal(result.statusCode,200);assert.equal(JSON.parse(calls[0].init.body).p_admin,false);assert.ok(!JSON.stringify(result.body).includes('fixture-private'))})
})

test('CMS caché: solo GET público exitoso y sin credenciales permite CDN; errores y administración no',async()=>{
  let broken=false
  const run=catalogController(()=>({
    catalog:{read:async actor=>{if(broken)throw {status:503,message:'Offline'};return {species:actor?[{publication:'draft'}]:[],enclosures:[]}}},
    identity:{catalogAdmin:async()=>({id:'admin'})},
  }))
  async function get(url,headers={}) {
    const req={method:'GET',url,headers}
    const res={headers:{},setHeader(k,v){this.headers[k]=v},status(v){this.statusCode=v;return this},json(v){this.body=v;return this}}
    await run(req,res);return res
  }
  const publicResult=await get('/api/fauna')
  assert.equal(publicResult.headers['Cache-Control'],'public, max-age=0, s-maxage=60')
   assert.equal(publicResult.headers.Vary,'Authorization')
   assert.deepEqual(publicResult.body.species,[])
   const withCookie=await get('/api/fauna',{cookie:'session=fixture'})
   assert.deepEqual(withCookie.body,publicResult.body)
   assert.equal(withCookie.headers['Cache-Control'],'no-store')
   const adminResult=await get('/api/fauna?admin=1',{authorization:'Bearer fixture'})
   assert.deepEqual(adminResult.body.species,[{publication:'draft'}])
   assert.equal(adminResult.headers['Cache-Control'],'no-store')
  for(const [url,headers] of [
    ['/api/fauna?admin=1',{authorization:'Bearer fixture'}],
    ['/api/fauna?refresh=123',{}],
    ['/api/fauna',{authorization:'Bearer fixture'}],
    ['/api/fauna',{cookie:'session=fixture'}],
  ]) assert.equal((await get(url,headers)).headers['Cache-Control'],'no-store')
  broken=true
  assert.equal((await get('/api/fauna')).headers['Cache-Control'],'no-store')
  const write=await request(handler,'POST',{},'')
  assert.equal(write.headers['Cache-Control'],'no-store')
})
test('CMS media: imagen recodificada, firma de audio y rechazo de formatos/tamaños antes de almacenar',async()=>{
  await fixture(async calls=>{
    const image=await sharp({create:{width:24,height:24,channels:3,background:'#0d4a2e'}}).webp().toBuffer()
    const result=await request(media,'POST',image,'Bearer fixture','image/webp')
    assert.equal(result.statusCode,201);assert.match(result.body.src,/\/species-media\/[a-f0-9-]+\.webp$/)
    const stored=()=>calls.filter(c=>c.path.startsWith('/storage/')).length
    const before=stored()
    assert.equal((await request(media,'POST',Buffer.from('<svg/>'),'Bearer fixture','image/webp')).statusCode,400)
    assert.equal((await request(media,'POST',image,'Bearer fixture','image/svg+xml')).statusCode,415)
    assert.equal((await request(media,'POST',Buffer.alloc(33),'Bearer fixture','audio/mpeg')).statusCode,400)
    assert.equal((await request(media,'POST',Buffer.alloc(3145729),'Bearer fixture','audio/mpeg')).statusCode,413)
    assert.equal(stored(),before)
  })
})
test('CMS API: rechaza sin sesión, anónimos, dominio ajeno y no miembros, sin escrituras',async()=>{
  for(const options of [{authorization:''},{anonymous:true},{email:'staff@example.com'},{nonMember:true}])await fixture(async calls=>{
    const result=await request(handler,'POST',{action:'species-save',record:seedCatalog.species[0],version:1},options.authorization??'Bearer fixture')
    assert.ok([401,403].includes(result.statusCode));assert.equal(calls.filter(c=>c.path.includes('zoo_catalog_change')).length,0)
    const uploaded=await request(media,'POST','data',options.authorization??'Bearer fixture');assert.ok([401,403].includes(uploaded.statusCode))
  },options)
})
test('CMS API: autoriza miembro institucional, valida payload y transmite versión y actor al RPC',async()=>{
  await fixture(async calls=>{
    const result=await request(handler,'POST',{action:'species-save',record:seedCatalog.species[0],version:1})
    assert.equal(result.statusCode,200)
    const mutation=JSON.parse(calls.find(c=>c.path.endsWith('zoo_catalog_change')).init.body)
    assert.equal(mutation.p_expected,1);assert.equal(mutation.p_actor,'11111111-1111-4111-8111-111111111111')
    const invalid=await request(handler,'POST',{action:'species-save',record:{},version:1});assert.equal(invalid.statusCode,400)
  })
  await fixture(async()=>{const result=await request(handler,'POST',{action:'species-delete',record:{slug:'puma'},version:1});assert.equal(result.statusCode,409);assert.equal(result.body.code,'VERSION_CONFLICT')},{conflict:true})
})
