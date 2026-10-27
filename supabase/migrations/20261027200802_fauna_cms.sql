-- CMS de fauna. No modifica permisos ni registros de las funciones existentes.
create table public.zoo_species (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  profile jsonb not null check (jsonb_typeof(profile)='object' and octet_length(profile::text) <= 80000),
  publication text not null check (publication in ('published','draft','archived')),
  visit_status text not null check (visit_status in ('available','unavailable')),
  public_notice text not null default '' check (length(public_notice)<=1000),
  version integer not null default 1 check (version>0),
  check (profile->>'slug'=slug and length(btrim(profile->>'name')) between 1 and 150)
);
create table public.zoo_enclosures (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id)<=100),
  number integer not null unique check (number between 1 and 999),
  name text not null check (length(btrim(name)) between 1 and 200),
  x numeric, y numeric,
  status text not null check (status in ('open','maintenance')),
  public_notice text not null default '' check (length(public_notice)<=1000),
  version integer not null default 1 check (version>0),
  check ((x is null and y is null) or (x is not null and y is not null and x between 0 and 1920 and y between 0 and 1080))
);
create table public.zoo_species_enclosures (
  species_slug text not null references public.zoo_species(slug) on delete cascade,
  enclosure_id text not null references public.zoo_enclosures(id) on delete restrict,
  primary key (species_slug,enclosure_id)
);
create index zoo_species_enclosures_enclosure_idx on public.zoo_species_enclosures(enclosure_id);
create index zoo_species_publication_idx on public.zoo_species(publication);

alter table public.zoo_species enable row level security;
alter table public.zoo_enclosures enable row level security;
alter table public.zoo_species_enclosures enable row level security;
revoke all on public.zoo_species,public.zoo_enclosures,public.zoo_species_enclosures from public,anon,authenticated,service_role;
grant select on public.zoo_species,public.zoo_enclosures,public.zoo_species_enclosures to anon,authenticated;
grant select,insert,update,delete on public.zoo_species,public.zoo_enclosures,public.zoo_species_enclosures to service_role;
create policy published_species_read on public.zoo_species for select to anon,authenticated using (publication='published');
create policy enclosures_read on public.zoo_enclosures for select to anon,authenticated using (true);
create policy published_assignments_read on public.zoo_species_enclosures for select to anon,authenticated using (
  exists(select 1 from public.zoo_species s where s.slug=species_slug and s.publication='published')
);

create table private.zoo_catalog_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_key text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index zoo_catalog_audit_actor_idx on private.zoo_catalog_audit(actor_id);
alter table private.zoo_catalog_audit enable row level security;
revoke all on private.zoo_catalog_audit from public,anon,authenticated,service_role;
grant select,insert on private.zoo_catalog_audit to service_role;
grant usage,select on sequence private.zoo_catalog_audit_id_seq to service_role;
create policy server_audit_read on private.zoo_catalog_audit for select to service_role using (true);
create policy server_audit_insert on private.zoo_catalog_audit for insert to service_role with check (true);

-- Lectura coherente en una sola sentencia. Solo el servidor puede solicitar borradores.
create function public.zoo_catalog_read(p_admin boolean default false) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'species',coalesce((select jsonb_agg(jsonb_build_object(
      'slug',s.slug,'profile',s.profile,'publication',s.publication,'visitStatus',s.visit_status,
      'publicNotice',s.public_notice,'version',s.version,
      'enclosureIds',coalesce((select jsonb_agg(e.enclosure_id order by e.enclosure_id) from public.zoo_species_enclosures e where e.species_slug=s.slug),'[]'::jsonb)
    ) order by s.profile->>'name') from public.zoo_species s where p_admin or s.publication='published'),'[]'::jsonb),
    'enclosures',coalesce((select jsonb_agg(jsonb_build_object(
      'id',e.id,'n',e.number,'name',e.name,'position',case when e.x is null then 'null'::jsonb else jsonb_build_array(e.x,e.y) end,
      'status',e.status,'publicNotice',e.public_notice,'version',e.version
    ) order by e.number) from public.zoo_enclosures e),'[]'::jsonb)
  );
$$;
revoke all on function public.zoo_catalog_read(boolean) from public,anon,authenticated;
grant execute on function public.zoo_catalog_read(boolean) to service_role;

-- Versionado optimista y escritura de ficha + relaciones + auditoría en una transacción.
-- SECURITY INVOKER: no se elevan privilegios; la API verifica sesión, dominio y membresía.
create function public.zoo_catalog_change(p_action text,p_record jsonb,p_expected integer,p_actor uuid) returns void
language plpgsql security invoker set search_path='' as $$
declare old_species public.zoo_species; old_enclosure public.zoo_enclosures;
  entity text; prior jsonb; next_data jsonb;
begin
  if p_actor is null or p_expected is null or p_expected<0 then raise exception 'Invalid mutation' using errcode='22023'; end if;
  if p_action in ('species-save','species-delete') then
    entity:=p_record->>'slug';
    select * into old_species from public.zoo_species where slug=entity for update;
    if (old_species.slug is null and p_expected<>0) or (old_species.slug is not null and old_species.version<>p_expected) then
      raise exception 'Version conflict' using errcode='40001';
    end if;
    prior:=case when old_species.slug is null then null else to_jsonb(old_species) || jsonb_build_object('enclosureIds',
      coalesce((select jsonb_agg(enclosure_id) from public.zoo_species_enclosures where species_slug=entity),'[]'::jsonb)) end;
    if p_action='species-delete' then
      if old_species.slug is null then raise exception 'Missing species' using errcode='22023'; end if;
      delete from public.zoo_species where slug=entity;
    else
      insert into public.zoo_species(slug,profile,publication,visit_status,public_notice,version)
      values(entity,p_record->'profile',p_record->>'publication',p_record->>'visitStatus',p_record->>'publicNotice',p_expected+1)
      on conflict(slug) do update set profile=excluded.profile,publication=excluded.publication,
        visit_status=excluded.visit_status,public_notice=excluded.public_notice,version=excluded.version
      where public.zoo_species.version=p_expected;
      if not found then raise exception 'Version conflict' using errcode='40001'; end if;
      delete from public.zoo_species_enclosures where species_slug=entity;
      insert into public.zoo_species_enclosures(species_slug,enclosure_id)
        select entity,value from jsonb_array_elements_text(p_record->'enclosureIds');
      next_data:=p_record;
    end if;
  elsif p_action in ('enclosure-save','enclosure-delete') then
    entity:=p_record->>'id';
    select * into old_enclosure from public.zoo_enclosures where id=entity for update;
    if (old_enclosure.id is null and p_expected<>0) or (old_enclosure.id is not null and old_enclosure.version<>p_expected) then
      raise exception 'Version conflict' using errcode='40001';
    end if;
    prior:=case when old_enclosure.id is null then null else to_jsonb(old_enclosure) end;
    if p_action='enclosure-delete' then
      if old_enclosure.id is null then raise exception 'Missing enclosure' using errcode='22023'; end if;
      delete from public.zoo_enclosures where id=entity;
    else
      insert into public.zoo_enclosures(id,number,name,x,y,status,public_notice,version)
      values(entity,(p_record->>'n')::integer,p_record->>'name',(p_record->'position'->>0)::numeric,
        (p_record->'position'->>1)::numeric,p_record->>'status',p_record->>'publicNotice',p_expected+1)
      on conflict(id) do update set number=excluded.number,name=excluded.name,x=excluded.x,y=excluded.y,
        status=excluded.status,public_notice=excluded.public_notice,version=excluded.version
      where public.zoo_enclosures.version=p_expected;
      if not found then raise exception 'Version conflict' using errcode='40001'; end if;
      next_data:=p_record;
    end if;
  else raise exception 'Invalid action' using errcode='22023'; end if;
  insert into private.zoo_catalog_audit(actor_id,action,entity_key,before_data,after_data)
    values(p_actor,p_action,entity,prior,next_data);
end;
$$;
revoke all on function public.zoo_catalog_change(text,jsonb,integer,uuid) from public,anon,authenticated;
grant execute on function public.zoo_catalog_change(text,jsonb,integer,uuid) to service_role;

-- Solo recursos educativos públicos; nunca documentos, datos veterinarios o fotos de visitantes.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('species-media','species-media',true,3145728,array['image/webp','audio/mpeg','audio/ogg','audio/wav'])
on conflict(id) do nothing;
-- Sin políticas de escritura cliente. Las cargas pasan exclusivamente por la API autorizada.
