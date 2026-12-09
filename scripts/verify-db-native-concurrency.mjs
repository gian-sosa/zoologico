// PostgreSQL nativo y efímero: ningún URI, usuario o clave de producción.
// C9_PG_BIN=/ruta/bin C9_PG_DRIVER=/ruta/node_modules/pg node scripts/verify-db-native-concurrency.mjs [informe.json]
// C9_PG_SHARE permite indicar los datos compartidos de distribuciones portables.
// C9_PG_LOOPBACK=1 habilita el modo local cuando el entorno bloquea sockets Unix.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { appendFile, readFile, readdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { isAbsolute, join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as pause } from 'node:timers/promises'
import { promisify } from 'node:util'
import { createClaims } from '../server/modules/claims/application/claims.mjs'

const exec = promisify(execFile)
const [output] = process.argv.slice(2)
const bin = process.env.C9_PG_BIN
assert.ok(bin && isAbsolute(bin), 'C9_PG_BIN debe apuntar a binarios PostgreSQL locales')
const require = createRequire(import.meta.url)
const driver = process.env.C9_PG_DRIVER
assert.ok(!driver || isAbsolute(driver), 'C9_PG_DRIVER debe ser una ruta absoluta local')
const { Client } = require(driver || 'pg')
const base = await mkdtemp(join(tmpdir(), 'totorilla-pg-'))
const data = join(base, 'data')
const role = 'fixture_owner'
const loopback = process.env.C9_PG_LOOPBACK === '1'
const password = randomBytes(32).toString('hex')
const host = loopback ? '127.0.0.1' : base
async function unusedLoopbackPort() {
  const socket = createServer()
  await new Promise((resolve, reject) => {
    socket.once('error', reject)
    socket.listen(0, '127.0.0.1', resolve)
  })
  const selected = socket.address().port
  await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()))
  return selected
}
const port = loopback ? await unusedLoopbackPort() : 54691
const users = {
  general: '90000000-0000-4000-8000-000000000001',
  admin: '90000000-0000-4000-8000-000000000002',
  visitor: '90000000-0000-4000-8000-000000000003',
}
const emails = { general: 'general-c9@unsch.edu.pe', admin: 'admin-c9@unsch.edu.pe', other: 'colaborador-c9@unsch.edu.pe' }
const claimKey = '90000000-0000-4000-8000-000000000005'
const migrationUrl = new URL('../supabase/migrations/', import.meta.url)
const hash = text => createHash('sha256').update(text).digest('hex')
const provenance = []
const sessions = []

const command = (name, args) => exec(join(bin, name), args, { timeout: 20_000 })
async function connect() {
  const client = new Client({
    host, port, user: role, database: 'postgres',
    password, ssl: false, connectionTimeoutMillis: 5000,
    statement_timeout: 8000, lock_timeout: 5000, idle_in_transaction_session_timeout: 12000,
  })
  await client.connect()
  sessions.push(client)
  return client
}

async function seed(db) {
  await db.query(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key, aud text, role text, email text,
      is_anonymous boolean, email_confirmed_at timestamptz);
    create table auth.identities(user_id uuid references auth.users(id), provider text);
    create function auth.uid() returns uuid language sql stable as
      $$select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid$$;
    grant usage on schema auth to anon, authenticated, service_role;
    create table storage.buckets(id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text references storage.buckets(id), name text, primary key(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    grant select,insert,delete on storage.objects to authenticated,service_role;
  `)
  for (const [key, id] of Object.entries(users)) {
    const visitor = key === 'visitor'
    await db.query("insert into auth.users values ($1,'authenticated','authenticated',$2,$3,$4)",
      [id, emails[key] ?? null, visitor, visitor ? null : new Date()])
    if (!visitor) await db.query("insert into auth.identities values ($1,'google')", [id])
  }
  for (const name of (await readdir(migrationUrl)).filter(x => x.endsWith('.sql')).sort()) {
    // Se omiten solo los dos archivos de contenido de referencia; el esquema y sus reglas son los reales.
    if (name.includes('fauna_initial_catalog') || name.includes('fauna_conservation_review')) continue
    if (name.includes('staff_hierarchy')) {
      await db.query('insert into public.photo_admins(user_id) values ($1)', [users.general])
      await db.query("delete from storage.buckets where id = 'visitor-photos'")
    }
    const sql = await readFile(new URL(name, migrationUrl), 'utf8')
    await db.query(sql)
    provenance.push({ name, sha256: hash(sql) })
    if (name.includes('staff_hierarchy')) {
      // El perfil histórico de la migración nunca se crea: se sustituye por el fixture sintético.
      await db.query('alter table public.photo_admins disable trigger protect_staff_member_before_change')
      await db.query("update public.photo_admins set role='administrador_general' where user_id=$1", [users.general])
      await db.query('alter table public.photo_admins enable trigger protect_staff_member_before_change')
    }
  }
  await db.query("insert into public.staff_invitations(email,role,invited_by) values ($1,'administrador_zoologico',$2)", [emails.admin, users.general])
  await db.query("insert into public.photo_admins(user_id,email,role) values ($1,$2,'administrador_zoologico')", [users.admin, emails.admin])
}

const initial = 'read committed'
async function overlap(db, a, b, first, second) {
  await a.query('begin isolation level read committed')
  let competing
  try {
    const accepted = await first()
    competing = second().then(value => ({ value }), error => ({ error }))
    let waited = false
    for (let i = 0; i < 100 && !waited; i++) {
      const { rows } = await db.query('select $1 = any(pg_blocking_pids($2)) as waiting', [a.processID, b.processID])
      waited = rows[0].waiting
      if (!waited) await pause(20)
    }
    assert.ok(waited, 'No se observó solapamiento en dos sesiones del servidor')
    await a.query('commit')
    return { accepted, competing: await competing, lockObserved: waited }
  } finally {
    await a.query('rollback')
    await competing
  }
}

const inspect = (db, sql, params) => db.query(sql, params).then(result => result.rows[0])
function claimApplication(session) {
  return createClaims({
    hash,
    receipt: { send: async (claim) => claim.receipt_email_status },
    repository: {
      insert: row => inspect(session, `
        insert into public.consumer_claims(submission_key,payload_hash,details,provider,receipt_email_status)
        values ($1,$2,$3,$4,$5) returning *`,
      [row.submission_key, row.payload_hash, row.details, row.provider, row.receipt_email_status]),
      findSubmission: key => inspect(session, 'select * from public.consumer_claims where submission_key=$1', [key]),
    },
  })
}

const document = db => db.query(`
  insert into public.discount_requests(owner_id,name,email,document_type,subject,message,consent_at)
  values ($1,'Visitante sintético','c9@example.test','Solicitud','Asunto sintético C9','Contenido de prueba para el control de simultaneidad.',now())`, [users.visitor])
const enclosure = (db, name, expected) => db.query(
  "select public.zoo_catalog_change('enclosure-save', $1, $2, $3)",
  [{ id: 'recinto-c9', n: 901, name, position: [10, 20], status: 'open', publicNotice: '' }, expected, users.general])
const staff = (db, actor, action, email, level = null) => db.query(
  'select public.manage_staff($1,$2,$3,$4)', [actor, action, email, level])

async function verify(db, a, b) {
  await a.query('set role service_role')
  await b.query('set role service_role')
  const results = []
  const details = {
    name: 'Persona sintética', document_type: 'DNI', document_number: '00000015', address: 'Dirección de prueba C9',
    item_type: 'Servicio', kind: 'Reclamo', item_description: 'Servicio educativo sintético', detail: 'Detalle sintético de la reclamación',
    request: 'Solicitud sintética de revisión', response_channel: 'Domicilio', conformity: true,
  }
  const provider = { name: 'Zoológico de prueba' }
  const input = { submission_key: claimKey, details }
  const appA = claimApplication(a)
  const appB = claimApplication(b)
  const claim = await overlap(db, a, b, () => appA.submit(input, provider), () => appB.submit(input, provider))
  assert.ifError(claim.competing.error)
  assert.equal(claim.accepted.code, claim.competing.value.code)
  assert.notEqual(claim.accepted.code, undefined)
  await assert.rejects(appB.submit({ ...input, details: { ...details, detail: 'Detalle sintético alternativo de la reclamación' } }, provider), { kind: 'conflict' })
  const countClaims = (await inspect(db, 'select count(*)::int as n from public.consumer_claims where submission_key=$1', [claimKey])).n
  assert.equal(countClaims, 1)
  results.push({ case: 'claims-idempotency', lockObserved: claim.lockObserved, sameReceiptCode: true, persistedRows: countClaims, changedPayloadRejected: true, scope: 'registro y recuperación; correo no ejecutado, no mide reenvíos ni entrega' })

  for (let i = 0; i < 9; i++) await document(a)
  const quota = await overlap(db, a, b, () => document(a), () => document(b))
  assert.equal(quota.competing.error?.code, 'P0001')
  assert.match(quota.competing.error.message, /Daily submission quota exceeded/)
  const countDocs = (await inspect(db, 'select count(*)::int as n from public.discount_requests where owner_id=$1', [users.visitor])).n
  const quotaTotal = (await inspect(db, 'select total from private.daily_submissions where owner_id=$1', [users.visitor])).total
  assert.equal(countDocs, 10)
  assert.equal(quotaTotal, 10)
  results.push({ case: 'daily-document-quota', lockObserved: quota.lockObserved, acceptedDocuments: countDocs, dailyCounter: quotaTotal, rejectedSqlState: quota.competing.error.code })

  await enclosure(a, 'Recinto sintético inicial', 0)
  const catalog = await overlap(db, a, b,
    () => enclosure(a, 'Recinto sintético confirmado', 1), () => enclosure(b, 'Recinto sintético desactualizado', 1))
  assert.equal(catalog.competing.error?.code, '40001')
  assert.match(catalog.competing.error.message, /Version conflict/)
  const stored = await inspect(db, "select name,version from public.zoo_enclosures where id='recinto-c9'")
  const catalogAudit = (await inspect(db, "select count(*)::int as n from private.zoo_catalog_audit where entity_key='recinto-c9'")).n
  assert.deepEqual(stored, { name: 'Recinto sintético confirmado', version: 2 })
  assert.equal(catalogAudit, 2)
  results.push({ case: 'catalog-optimistic-version', lockObserved: catalog.lockObserved, finalVersion: stored.version, auditRowsIncludingCreation: catalogAudit, rejectedSqlState: catalog.competing.error.code })

  const hierarchy = await overlap(db, a, b,
    () => staff(a, users.general, 'revoke', emails.admin), () => staff(b, users.admin, 'invite', emails.other, 'colaborador'))
  assert.equal(hierarchy.competing.error?.code, '42501')
  assert.match(hierarchy.competing.error.message, /Permiso de personal insuficiente/)
  const staffState = await inspect(db, `
    select (select count(*)::int from public.photo_admins where user_id=$1) as revoked_member,
      (select count(*)::int from public.staff_invitations where email=$2) as forbidden_invite,
      (select count(*)::int from public.staff_audit where target_email=$2) as forbidden_audit,
      (select count(*)::int from public.staff_audit where target_email=$3 and operation='revoke') as revoke_audit`,
  [users.admin, emails.other, emails.admin])
  assert.deepEqual(staffState, { revoked_member: 0, forbidden_invite: 0, forbidden_audit: 0, revoke_audit: 1 })
  results.push({ case: 'staff-revocation-vs-invite', lockObserved: hierarchy.lockObserved, resultingInvitations: 0, recordedRevocations: 1, rejectedSqlState: hierarchy.competing.error.code })
  return results
}

let started = false
try {
  const share = process.env.C9_PG_SHARE
  const auth = loopback ? ['--auth-host=scram-sha-256', '--auth-local=reject', '--pwfile=' + join(base, 'password')]
    : ['--auth-local=trust', '--auth-host=reject']
  if (loopback) await writeFile(join(base, 'password'), password + '\n', { mode: 0o600 })
  await command('initdb', ['-D', data, '-U', role, ...(share ? ['-L', share] : []), '--encoding=UTF8', '--locale=C', ...auth])
  if (loopback) await rm(join(base, 'password'))
  // Sin endpoints remotos: socket privado por defecto, o solo loopback en entornos sin AF_UNIX.
  const log = join(base, 'postgres.log')
  const socketDir = loopback ? '' : base.replaceAll("'", "''").replaceAll('\\', '\\\\')
  await appendFile(join(data, 'postgresql.conf'),
    `\nlisten_addresses = '${loopback ? host : ''}'\nunix_socket_directories = '${socketDir}'\nport = ${port}\n`)
  try {
    await command('pg_ctl', ['-D', data, '-l', log, '-w', 'start'])
  } catch (error) {
    throw new Error(await readFile(log, 'utf8').catch(() => error.message), { cause: error })
  }
  started = true
  const db = await connect()
  const a = await connect()
  const b = await connect()
  assert.equal(new Set(sessions.map(x => x.processID)).size, 3, 'Las conexiones deben usar procesos PostgreSQL distintos')
  const engine = await inspect(db, "select version(), current_setting('listen_addresses') as listen, inet_client_addr() as client")
  assert.equal(engine.listen, loopback ? '127.0.0.1' : '')
  assert.equal(engine.client, loopback ? '127.0.0.1' : null)
  await seed(db)
  const scenarios = await verify(db, a, b)
  const report = {
    criterion: 9, node: process.version, testedAt: new Date().toISOString(), engine: engine.version,
    isolation: initial, transport: loopback ? 'TCP solo loopback (127.0.0.1), puerto efímero y credencial sintética temporal' : 'socket Unix privado; TCP deshabilitado',
    productionConnection: false, data: 'sintéticos, esquema de migraciones reales',
    concurrentSessions: 2, observerSessions: 1, migrations: provenance, scenarios,
    limitations: ['Cada prueba coordina un único solapamiento controlado; no estima capacidad.', 'No prueba Supabase alojado ni envío de correo.'],
  }
  const json = JSON.stringify(report, null, 2) + '\n'
  if (output) await writeFile(output, json, { flag: 'wx' })
  process.stdout.write(json)
} finally {
  try {
    await Promise.allSettled(sessions.map(x => x.end()))
    if (started) await command('pg_ctl', ['-D', data, '-w', '-m', 'immediate', 'stop'])
  } finally {
    await rm(base, { recursive: true, force: true })
  }
}
