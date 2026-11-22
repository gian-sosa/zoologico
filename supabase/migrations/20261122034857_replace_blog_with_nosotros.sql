-- Retira Blog y su almacenamiento vacío; conserva la membresía administrativa
-- compartida por todo el sitio (photo_admins es un nombre histórico).
drop policy public_reads_published_photo_objects on storage.objects;
drop policy visitor_reads_allowed_objects on storage.objects;
create policy admin_reads_request_documents on storage.objects for select to authenticated
  using (bucket_id = 'request-documents' and (select private.is_admin()) and exists (
    select 1 from public.discount_requests d
    where d.attachment_path = storage.objects.name and d.submission_status = 'received'
  ));
drop table public.visitor_photos;
-- Retirar el bucket visitor-photos mediante Storage API (no SQL).
-- En el proyecto conectado ya se eliminó después de verificar que estaba vacío.
delete from private.daily_submissions where kind = 'photo';
alter table private.daily_submissions drop constraint daily_submissions_kind_check;
alter table private.daily_submissions add constraint daily_submissions_kind_check check (kind = 'document');
create or replace function private.enforce_submission_quota() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare submitted integer;
begin
  insert into private.daily_submissions as counters(owner_id, kind, day, total)
    values (new.owner_id, 'document', (now() at time zone 'America/Lima')::date, 1)
    on conflict (owner_id, kind, day) do update set total = counters.total + 1
    returning total into submitted;
  if submitted > 10 then
    raise exception 'Daily submission quota exceeded' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create table public.nosotros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 150),
  biografia text not null check (char_length(btrim(biografia)) between 1 and 2000),
  ocupacion text not null check (char_length(btrim(ocupacion)) between 1 and 150),
  foto_path text not null unique check (foto_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.nosotros enable row level security;
revoke all on public.nosotros from public, anon, authenticated, service_role;
grant select on public.nosotros to anon, authenticated;
grant insert (id, nombre, biografia, ocupacion, foto_path),
  update (id, nombre, biografia, ocupacion, foto_path), delete on public.nosotros to authenticated;
grant select, insert, update, delete on public.nosotros to service_role;
create policy public_reads_team on public.nosotros for select to anon, authenticated using (true);
create policy admin_inserts_team on public.nosotros for insert to authenticated
  with check ((select private.is_admin()));
create policy admin_updates_team on public.nosotros for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_deletes_team on public.nosotros for delete to authenticated
  using ((select private.is_admin()));
create trigger nosotros_updated_at before update on public.nosotros
  for each row execute function private.touch_updated_at();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('nosotros', 'nosotros', true, 307200, array['image/webp']);
create policy admin_reads_team_photos on storage.objects for select to authenticated
  using (bucket_id = 'nosotros' and (select private.is_admin()));
create policy admin_uploads_team_photos on storage.objects for insert to authenticated
  with check (bucket_id = 'nosotros' and (select private.is_admin())
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$');
create policy admin_deletes_team_photos on storage.objects for delete to authenticated
  using (bucket_id = 'nosotros' and (select private.is_admin())
    and not exists (select 1 from public.nosotros n where n.foto_path = storage.objects.name));

comment on table public.nosotros is 'Perfiles públicos de trabajadores. Edición exclusiva de administradores autorizados.';
