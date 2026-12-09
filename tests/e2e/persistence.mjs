// Adaptador de pruebas, no una implementación ni un reemplazo de Supabase.
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

export const roles = {
  general: 'administrador_general', admin: 'administrador_zoologico', collaborator: 'colaborador',
}
export const visitor = 'visitor'
export const seedPhoto = '10000000-0000-4000-8000-000000000010.webp'
export const identity = (key, i = Object.keys(roles).concat(visitor).indexOf(key)) => ({
  id: '10000000-0000-4000-8000-' + String(101 + i).padStart(12, '0'),
  email: key === visitor ? undefined : key + '@unsch.edu.pe',
  is_anonymous: key === visitor,
  role: 'authenticated', aud: 'authenticated', created_at: '2026-01-01T00:00:00Z',
  email_confirmed_at: key === visitor ? undefined : '2026-01-01T00:00:00Z',
  app_metadata: { provider: key === visitor ? 'anonymous' : 'google' },
  user_metadata: { full_name: key === visitor ? 'Visitante E2E' : 'Cuenta E2E ' + key },
})

export async function seedDatabase() {
  const db = new PGlite()
  try {
    await db.exec(`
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
      create table storage.objects(bucket_id text references storage.buckets(id), name text, primary key(bucket_id, name));
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon, authenticated, service_role;
      grant select, insert, delete on storage.objects to authenticated, service_role;
    `)
    const fixtures = [...Object.keys(roles), visitor].map(key => [key, identity(key)])
    for (const [key, u] of fixtures) {
      await db.query('insert into auth.users values ($1,$2,$3,$4,$5,$6)',
        [u.id,u.aud,u.role,u.email ?? null,u.is_anonymous,u.email_confirmed_at ?? null])
      if (key !== visitor) await db.query("insert into auth.identities values ($1,'google')", [u.id])
    }
    const directory = new URL('../../supabase/migrations/', import.meta.url)
    for (const name of (await readdir(directory)).filter(x => x.endsWith('.sql')).sort()) {
      // La membresía del General antecede a la migración de jerarquía.
      if (name.includes('staff_hierarchy')) {
        await db.query('insert into public.photo_admins(user_id) values ($1)', [identity('general').id])
        await db.exec("delete from storage.buckets where id = 'visitor-photos'")
      }
      await db.exec(await readFile(new URL(name, directory), 'utf8'))
      if (name.includes('staff_hierarchy')) {
        // Solo para sustituir la cuenta histórica por un principal totalmente sintético.
        await db.exec('alter table public.photo_admins disable trigger protect_staff_member_before_change')
        await db.query("update public.photo_admins set role = 'administrador_general' where user_id = $1", [identity('general').id])
        await db.exec('alter table public.photo_admins enable trigger protect_staff_member_before_change')
      }
    }
    for (const key of ['admin','collaborator']) {
      const u = identity(key)
      await db.query('insert into public.staff_invitations(email,role,invited_by) values ($1,$2,$3)', [u.email,roles[key],identity('general').id])
      await db.query('insert into public.photo_admins(user_id,email,role) values ($1,$2,$3)', [u.id,u.email,roles[key]])
    }
    await db.exec("update public.zoo_species set publication = 'draft' where slug = 'vizcacha'; insert into public.tariff_overrides(id,price) values ('adulto',8)")
    await db.query("insert into public.nosotros(nombre,ocupacion,biografia,foto_path) values ('Persona E2E','Cuidador','Perfil sintético para pruebas locales.',$1)", [seedPhoto])
    await db.query("insert into storage.objects values ('nosotros',$1)", [seedPhoto])
    return db
  } catch (error) {
    await db.close()
    throw error
  }
}

export function asRole(db, principal, fn) {
  return db.transaction(async tx => {
    await tx.exec('set local role ' + principal.role)
    await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: principal.user?.id ?? null })])
    return fn(tx)
  })
}
