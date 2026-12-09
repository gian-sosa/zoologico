// Subconjunto explícito del contrato HTTP necesario para ejercitar el SDK real.
// PostgreSQL decide permisos, restricciones y RPC: no se devuelven filas simuladas.
import assert from 'node:assert/strict'
import { asRole } from './persistence.mjs'

const tables = {
  tariff_overrides: ['id','price'],
  nosotros: ['id','nombre','biografia','ocupacion','foto_path'],
  discount_requests: ['id','owner_id','name','email','subject','document_type','message','attachment_path','submission_status','createdAt','institution','phone','document_number','consent_at'],
  consumer_claims: ['id','code','created_at','provider','details','receipt_email_status','provider_actions','response_text','response_sent_at','sequence_number','submission_key','payload_hash'],
  photo_admins: ['user_id','role','email','created_at'], staff_invitations: ['email','role','created_at','expires_at'],
}
const rpc = {
  zoo_catalog_read: ['p_admin'], zoo_catalog_change: ['p_action','p_record','p_expected','p_actor'],
  manage_staff: ['p_actor_id','p_operation','p_email','p_role'],
}
const field = (table, name) => {
  assert.ok(tables[table].includes(name), 'Columna no admitida: ' + table + '.' + name)
  return '"' + name + '"'
}
const json = (res, status, data) => {
  res.statusCode = status
  if (data === undefined) return res.end()
  res.setHeader('content-type','application/json')
  res.end(JSON.stringify(data))
}
async function bytes(req) {
  const chunks = []
  let n = 0
  for await (const part of req) {
    n += part.length
    assert.ok(n <= 4 * 1024 * 1024, 'Tamaño inesperado de fixture')
    chunks.push(part)
  }
  return Buffer.concat(chunks)
}
const input = async req => JSON.parse((await bytes(req)).toString())

async function tableRequest(db, principal, name, url, req, res) {
  assert.ok(Object.hasOwn(tables,name), 'Tabla no admitida: ' + name)
  const select = url.searchParams.get('select')
  const fields = select && select !== '*' ? select.split(',').map(x => field(name,x)).join(',') : '*'
  const params = []
  const param = value => { params.push(value); return '$' + params.length }
  const predicates = []
  for (const [column, value] of url.searchParams) {
    if (['select','order','limit','offset','on_conflict','columns'].includes(column)) continue
    if (value.startsWith('eq.')) predicates.push(field(name,column) + '=' + param(value.slice(3)))
    else if (value.startsWith('in.(') && value.endsWith(')')) {
      predicates.push(field(name,column) + ' in (' + value.slice(4,-1).split(',').map(param).join(',') + ')')
    } else throw new Error('Filtro no admitido: ' + value)
  }
  const where = predicates.length ? ' where ' + predicates.join(' and ') : ''
  const table = 'public.' + name
  const prefer = req.headers.prefer ?? ''
  const representation = prefer.includes('return=representation')
  const returning = representation ? ' returning ' + fields : ''
  const count = prefer.includes('count=exact')
  let sql, total
  if (req.method === 'GET') {
    const order = url.searchParams.get('order')?.split(',').map(value => {
      const [column,direction] = value.split('.')
      return field(name,column) + (direction === 'desc' ? ' desc' : ' asc')
    })
    const range = /^(\d+)-(\d+)$/.exec(req.headers.range ?? '')
    const offset = Number(url.searchParams.get('offset') ?? range?.[1] ?? 0)
    const limit = Number(url.searchParams.get('limit') ?? (range ? Number(range[2])-Number(range[1])+1 : 1000))
    assert.ok(Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(limit) && limit >= 0 && limit <= 1000)
    if (count) total = (await asRole(db,principal, tx => tx.query('select count(*)::int n from '+table+where,params))).rows[0].n
    sql = 'select '+fields+' from '+table+where + (order?.length ? ' order by '+order.join(',') : '')+' limit '+limit+' offset '+offset
  } else if (req.method === 'POST') {
    assert.equal(params.length,0)
    let data = await input(req)
    if (!Array.isArray(data)) data = [data]
    assert.ok(data.length)
    const columns = Object.keys(data[0])
    sql = 'insert into '+table+' ('+columns.map(x=>field(name,x)).join(',')+') values '+
      data.map(row=>'('+columns.map(x=>param(row[x])).join(',')+')').join(',')
    if (prefer.includes('resolution=merge-duplicates')) {
      const id = url.searchParams.get('on_conflict') ?? 'id'
      sql += ' on conflict ('+field(name,id)+') do update set '+columns.filter(x=>x!==id).map(x=>field(name,x)+'=excluded.'+field(name,x)).join(',')
    }
    sql += returning
  } else if (req.method === 'PATCH') {
    assert.ok(where)
    const entries = Object.entries(await input(req))
    sql = 'update '+table+' set '+entries.map(([x,v])=>field(name,x)+'='+param(v)).join(',')+where+returning
  } else if (req.method === 'DELETE') {
    assert.ok(where)
    sql = 'delete from '+table+where+returning
  } else return json(res,405,{ message:'Método no admitido' })
  const { rows } = await asRole(db,principal, tx => tx.query(sql,params))
  if (count) res.setHeader('content-range',rows.length ? '0-'+(rows.length-1)+'/'+total : '*/'+total)
  if (req.method !== 'GET' && !representation) return json(res,req.method === 'POST' ? 201 : 204)
  if (req.headers.accept?.includes('vnd.pgrst.object')) {
    if (rows.length !== 1) return json(res,406,{ code:'PGRST116', message:'JSON object requested', details:'The result contains '+rows.length+' rows' })
    return json(res,200,rows[0])
  }
  return json(res,200,rows)
}

export function transport({ db, objects, sessions, service, anonymous }) {
  const anon = { role:'anon' }
  return async (req,res,next) => {
    const url = new URL(req.url,'http://127.0.0.1')
    const path = url.pathname
    if (!/^\/(auth|rest|storage)\/v1\//.test(path)) return next()
    const token = req.headers.authorization?.replace(/^Bearer /i,'')
    const session = sessions.get(token)
    const principal = token === service ? { role:'service_role' } : session ? { role:'authenticated',user:session.user } : anon
    try {
      if (path === '/auth/v1/user') return json(res,session ? 200 : 401,session?.user ?? { message:'Sesión de prueba ausente' })
      if (path === '/auth/v1/signup' && req.method === 'POST') return json(res,200,anonymous())
      if (path === '/auth/v1/logout' && req.method === 'POST') {
        sessions.delete(token)
        return json(res,204)
      }
      if (path.startsWith('/rest/v1/rpc/')) {
        const name = path.split('/').at(-1)
        assert.ok(req.method === 'POST' && Object.hasOwn(rpc,name),'RPC inesperado: '+name)
        const payload = await input(req)
        const args = rpc[name]
        const { rows } = await asRole(db,principal,tx => tx.query(
          'select public.'+name+'('+args.map((k,i)=>k+' => $'+(i+1)).join(',')+') as result',
          args.map(k=>payload[k] ?? null)))
        return json(res,200,rows[0].result)
      }
      if (path.startsWith('/rest/v1/')) return await tableRequest(db,principal,path.split('/').at(-1),url,req,res)
      const match = /^\/storage\/v1\/object\/(public\/)?(nosotros|request-documents|species-media)(?:\/(.+))?$/.exec(path)
      if (match) {
        const [,publicRead,bucket,encoded] = match
        const key = encoded ? decodeURIComponent(encoded) : ''
        const object = bucket+'/'+key
        if (req.method === 'GET' && publicRead && ['nosotros','species-media'].includes(bucket) && key.endsWith('.webp') && objects.has(object)) {
          res.setHeader('content-type','image/webp')
          return res.end(objects.get(object))
        }
        if (req.method === 'POST' && !publicRead && key) {
          let buffer = await bytes(req)
          const contentType = req.headers['content-type'] ?? ''
          if (contentType.startsWith('multipart/form-data;')) {
            const form = await new Response(buffer, { headers:{ 'Content-Type':contentType } }).formData()
            const files = [...form.values()].filter(value=>value instanceof Blob)
            assert.equal(files.length,1,'Solo se permite un objeto sintético por subida')
            buffer = Buffer.from(await files[0].arrayBuffer())
          }
          await asRole(db,principal, tx=>tx.query('insert into storage.objects values ($1,$2)',[bucket,key]))
          objects.set(object,buffer)
          return json(res,200,{ Key:object, Id:key })
        }
        if (req.method === 'DELETE' && !key) {
          const { prefixes } = await input(req)
          const deleted = []
          for (const name of prefixes) {
            const { rows } = await asRole(db,principal,tx=>tx.query('delete from storage.objects where bucket_id=$1 and name=$2 returning name',[bucket,name]))
            if (rows.length) { objects.delete(bucket+'/'+name); deleted.push({ name }) }
          }
          return json(res,200,deleted)
        }
      }
      console.error('Ruta de prueba sin adaptador:',req.method,path)
      return json(res,404,{ message:'Contrato fuera del alcance de la prueba' })
    } catch (error) {
      const status = { '23505':409,'42501':403,'23514':400,'22P02':400,'P0002':404,'22023':400 }[error.code] ?? 500
      if (status === 500) console.error('Error de contrato local:',req.method,path,error)
      return json(res,status,{ code:error.code ?? 'FIXTURE_ERROR', message:error.message, details:error.detail ?? null })
    }
  }
}
