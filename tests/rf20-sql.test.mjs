import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const readSql = (path) => readFile(new URL(`../supabase/${path}`, import.meta.url), 'utf8')

test('RF20: autorización e integridad de reclamaciones en PostgreSQL local', async (t) => {
  const db = new PGlite()
  try {
    // Solo contratos mínimos de la plataforma; las políticas y RPC proceden de las migraciones.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (
        id uuid primary key, aud text, role text, email text,
        is_anonymous boolean, email_confirmed_at timestamptz
      );
      create table auth.identities (user_id uuid references auth.users(id), provider text);
      create function auth.uid() returns uuid language sql stable as
        $$select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid$$;
      grant usage on schema auth to anon, authenticated, service_role;
      create schema storage;
      create table storage.buckets (
        id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
      );
      create table storage.objects (bucket_id text, name text);
      alter table storage.objects enable row level security;
    `)
    for (const migration of [
      '20261023040645_secure_zoo_persistence.sql',
      '20261023041121_qualify_storage_policy_object_names.sql',
      '20261122034857_replace_blog_with_nosotros.sql',
    ]) {
      await db.exec(await readSql(`migrations/${migration}`))
    }

    // El esquema retira las políticas del antiguo bucket; su retiro operativo se
    // realizó con Storage API. Aquí solo simulamos ese estado de plataforma.
    await db.exec("delete from storage.buckets where id = 'visitor-photos'")
    const hierarchy = await readSql('migrations/20261122054054_staff_hierarchy_role_management.sql')
    const seedEmail = hierarchy.match(/where email = '([^']+)';/)?.[1]
    assert.ok(seedEmail, 'La migración debe identificar la membresía histórica del General')
    const general = '00000000-0000-4000-8000-000000000020'
    // UUID y datos ficticios; únicamente se reutiliza el identificador de la
    // configuración de migración. No hay cuenta real ni conexión OAuth.
    await db.query('insert into auth.users (id, email) values ($1, $2)', [general, seedEmail])
    await db.query('insert into public.photo_admins(user_id) values ($1)', [general])

    await db.exec(hierarchy)
    await db.exec(await readSql('migrations/20261129203848_staff_row_lock_permissions.sql'))
    const baseline = await db.query('select role from public.photo_admins where user_id = $1', [general])
    assert.equal(baseline.rows[0]?.role, 'administrador_general')

    const notices = []
    await db.exec(await readSql('tests/security.sql'), { onNotice: (notice) => notices.push(notice.message) })
    for (const id of ['CA1', 'CA2', 'CA3', 'CA4']) {
      assert.ok(notices.some((message) => message.startsWith(`PASS: RF20-${id} `)), `Falta ejecutar RF20-${id}`)
    }
    for (const notice of notices.filter((message) => message.startsWith('PASS:'))) t.diagnostic(notice)
    const { rows } = await db.query('show server_version')
    t.diagnostic(`PostgreSQL ${rows[0].server_version} (PGlite en memoria)`)
    const after = await db.query('select (select count(*) from public.consumer_claims)::int as claims, (select count(*) from auth.users)::int as users')
    assert.deepEqual(after.rows, [{ claims: 0, users: 1 }], 'La suite no debe conservar sus fixtures')
  } finally {
    await db.close()
  }
})
