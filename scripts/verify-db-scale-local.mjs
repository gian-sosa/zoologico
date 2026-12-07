// Diagnóstico local de la consulta paginada de Mesa de Partes. Sin red.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const admin = '00000000-0000-4000-8000-000000000001'
const volumes = [1_000, 25_000]
const inboxIndex = 'discount_requests_inbox_idx'
const pageSql = `select * from public.discount_requests
  where submission_status = 'received'
  order by "createdAt" desc, id desc limit 50 offset`
const countSql = "select count(*) from public.discount_requests where submission_status = 'received'"
const migrations = [
  '20261023040645_secure_zoo_persistence.sql',
  '20261023041121_qualify_storage_policy_object_names.sql',
  '20261122034857_replace_blog_with_nosotros.sql',
]

function planNodes(node) {
  return [node, ...(node.Plans ?? []).flatMap(planNodes)]
}

async function measure(db, sql) {
  const explain = async () => (await db.query(`explain (analyze, buffers, format json) ${sql}`)).rows[0]['QUERY PLAN'][0]
  await explain() // calentamiento; no se deshabilita ningún tipo de plan
  const plans = []
  for (let i = 0; i < 5; i += 1) plans.push(await explain())
  const sorted = plans.map(plan => plan['Execution Time']).sort((a, b) => a - b)
  const representative = plans.find(plan => plan['Execution Time'] === sorted[2])
  return {
    returnedRows: representative.Plan['Actual Rows'],
    executionMs: { median: sorted[2], min: sorted[0], max: sorted.at(-1) },
    scanTypes: [...new Set(planNodes(representative.Plan).map(node => node['Node Type']))],
    indexes: [...new Set(planNodes(representative.Plan).map(node => node['Index Name']).filter(Boolean))],
    plan: representative.Plan,
  }
}

const db = new PGlite() // en memoria, sin URL ni credenciales
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
    grant usage on schema auth to authenticated, service_role;
    create schema storage;
    create table storage.buckets (
      id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text, name text);
    alter table storage.objects enable row level security;
  `)
  for (const name of migrations) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8'))
  }
  await db.query('insert into auth.users(id) values ($1)', [admin])
  await db.query('insert into public.photo_admins(user_id) values ($1)', [admin])
  await db.query(`insert into auth.users(id)
    select md5('scale-owner-' || g)::uuid from generate_series(1, $1::integer) g`, [volumes.at(-1) / 5])
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [admin])

  let previous = 0
  const comparison = []
  for (const volume of volumes) {
    // Cinco solicitudes como máximo por cuenta ficticia: se conserva el trigger de cuota.
    await db.query(`insert into public.discount_requests
      (id, owner_id, name, email, document_type, subject, message, attachment_path, submission_status, consent_at, "createdAt")
      select id, owner_id, 'Persona de prueba', 'inbox@example.test', 'Solicitud', 'Prueba de escala',
        repeat('Texto sintético de prueba. ', 8),
        case when g % 5 = 0 then owner_id::text || '/' || id::text || '.pdf' end,
        case when g % 5 = 0 then 'uploading' else 'received' end,
        timestamp with time zone '2026-01-01 00:00:00+00',
        timestamp with time zone '2026-01-01 00:00:00+00' + (g / 3) * interval '1 second'
      from (
        select g, md5('scale-request-' || g)::uuid as id,
          md5('scale-owner-' || ((g - 1) / 5 + 1))::uuid as owner_id
        from generate_series($1::integer, $2::integer) g
      ) fixtures`, [previous + 1, volume])
    previous = volume
    await db.exec('analyze public.discount_requests; set role authenticated')
    const received = (await db.query(countSql)).rows[0].count
    assert.equal(Number(received), volume * 0.8)
    const firstPage = await measure(db, `${pageSql} 0`)
    const sameOffsetPage = await measure(db, `${pageSql} 500`)
    const deepPage = volume > 1_000 ? await measure(db, `${pageSql} ${volume / 2}`) : null
    const exactCount = await measure(db, countSql)
    assert.equal(firstPage.returnedRows, 50)
    assert.equal(sameOffsetPage.returnedRows, 50)
    if (deepPage) assert.equal(deepPage.returnedRows, 50)
    await db.exec('reset role')
    comparison.push({ syntheticRows: volume, receivedRows: Number(received), pageSize: 50,
      firstPage, sameOffsetPage: { offset: 500, ...sameOffsetPage },
      deepPage: deepPage ? { offset: volume / 2, ...deepPage } : null, exactCount })
  }

  assert.ok(comparison.at(-1).firstPage.indexes.includes(inboxIndex),
    `El plan de la primera página al mayor volumen no eligió ${inboxIndex} sin intervención`)
  const { rows } = await db.query('show server_version')
  console.log(JSON.stringify({
    environment: { scope: 'PGlite local en memoria; roles y datos sintéticos', postgresql: rows[0].server_version },
    measurement: '1 calentamiento y 5 EXPLAIN ANALYZE por consulta, en serie; incluye el conteo exacto de la bandeja',
    expectedIndex: inboxIndex,
    limits: 'Sin red, PostgREST, usuarios concurrentes ni medición de Supabase en producción; no usar estas latencias como SLA.',
    comparison,
  }, null, 2))
} finally {
  await db.close()
}
