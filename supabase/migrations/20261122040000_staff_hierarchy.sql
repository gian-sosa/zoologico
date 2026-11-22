-- Gestión jerárquica de personal. Compatible con el administrador actual.
-- Solo el administrador general puede invitar administradores del zoológico.
-- Los administradores del zoológico únicamente pueden invitar colaboradores.
alter table public.photo_admins add column role text not null default 'administrador_zoologico';
alter table public.photo_admins add column email text;

update public.photo_admins p set email = lower(u.email)
from auth.users u where u.id = p.user_id;
alter table public.photo_admins alter column email set not null;
alter table public.photo_admins add constraint photo_admins_role_check
  check (role in ('administrador_general','administrador_zoologico','colaborador'));
alter table public.photo_admins add constraint photo_admins_email_check
  check (email ~ '^[a-z0-9._%+\-]+@unsch[.]edu[.]pe$' and email = lower(email));
create unique index photo_admins_email_unique on public.photo_admins (email);

-- Únicamente la cuenta actualmente autorizada recibe el nivel máximo.
update public.photo_admins set role = 'administrador_general'
where email = 'gian.mallqui.27@unsch.edu.pe';
create unique index photo_admins_single_general
  on public.photo_admins (role) where role = 'administrador_general';

create table public.staff_invitations (
  email text primary key check (email ~ '^[a-z0-9._%+\-]+@unsch[.]edu[.]pe$' and email = lower(email)),
  role text not null check (role in ('administrador_zoologico','colaborador')),
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days')
);
alter table public.staff_invitations enable row level security;
revoke all on public.staff_invitations from public, anon, authenticated, service_role;
grant select, insert, delete on public.staff_invitations to service_role;

create table public.staff_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  operation text not null check (operation in ('invite','activate','revoke','cancel_invite')),
  target_email text not null,
  target_role text not null,
  created_at timestamptz not null default now()
);
alter table public.staff_audit enable row level security;
revoke all on public.staff_audit from public, anon, authenticated, service_role;
grant select, insert on public.staff_audit to service_role;
grant usage, select on sequence public.staff_audit_id_seq to service_role;

-- Cada operación existente que usa private.is_admin() debe excluir a
-- colaboradores: no pueden leer bandejas privadas ni modificar tarifas.
create or replace function private.is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.photo_admins
    where user_id = (select auth.uid())
      and role in ('administrador_general','administrador_zoologico')
  );
$$;

-- Se impide suprimir o degradar la única cuenta de Administrador General,
-- incluso ante errores de programación en el servidor.
create function private.protect_staff_member() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'DELETE' and old.role = 'administrador_general' then
    raise exception 'El Administrador General no se puede eliminar.';
  end if;
  if tg_op = 'UPDATE' and (
      new.role is distinct from old.role or new.email is distinct from old.email
      or new.user_id is distinct from old.user_id
  ) then
    raise exception 'Los roles son inmutables: retire e invite nuevamente.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.protect_staff_member() from public, anon, authenticated;
create trigger protect_staff_member_before_change
  before update or delete on public.photo_admins
  for each row execute function private.protect_staff_member();

-- Canjear una invitación es atómico: el alta consume la invitación y
-- verifica contra auth.users que la identidad institucional Google es real.
create function private.activate_staff_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare invited record;
begin
  if new.role = 'administrador_general' then
    raise exception 'No está permitido crear otro Administrador General.';
  end if;
  if not exists (
    select 1 from auth.users u
    where u.id = new.user_id
      and u.email_confirmed_at is not null
      and lower(u.email) = new.email
      and exists (
        select 1 from auth.identities i
        where i.user_id = u.id and i.provider = 'google'
      )
  ) then
    raise exception 'Se requiere una identidad Google institucional verificada.';
  end if;
  select role, invited_by into invited
    from public.staff_invitations
    where email = new.email and expires_at > now()
    for update;
  if not found or invited.role <> new.role then
    raise exception 'Invitación inexistente, vencida o no válida.';
  end if;
  delete from public.staff_invitations where email = new.email;
  insert into public.staff_audit (actor_id,operation,target_email,target_role)
    values (new.user_id,'activate',new.email,new.role);
  return new;
end;
$$;
revoke all on function private.activate_staff_invitation() from public, anon, authenticated;
create trigger activate_staff_invitation_before_insert
  before insert on public.photo_admins
  for each row execute function private.activate_staff_invitation();

comment on table public.photo_admins is
  'Tres niveles: administrador_general (único), administrador_zoologico y colaborador. Solo el backend con service_role administra membresías; jamás el navegador.';
comment on table public.staff_invitations is
  'Invitaciones por correo institucional a cuentas Google, canjeadas al iniciar sesión; no exponer a clientes.';

-- Las altas y bajas son transacciones indivisibles. La función es invocable
-- únicamente mediante service_role desde el backend; no se expone a visitantes.
create function public.manage_staff(
  p_actor_id uuid, p_operation text, p_email text, p_role text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  actor_role text;
  target_role text;
  target_id uuid;
  pending_role text;
begin
  select role into actor_role from public.photo_admins
    where user_id=p_actor_id for share;
  if actor_role is null or actor_role not in ('administrador_general','administrador_zoologico') then
    raise exception 'Permiso de personal insuficiente' using errcode='42501';
  end if;
  if p_email is null or p_email <> lower(btrim(p_email))
     or p_email !~ '^[a-z0-9._%+\-]+@unsch[.]edu[.]pe$' then
    raise exception 'Correo institucional inválido' using errcode='22023';
  end if;
  if p_operation = 'invite' then
    if not (
      (actor_role = 'administrador_general' and p_role in ('administrador_zoologico','colaborador'))
      or (actor_role = 'administrador_zoologico' and p_role = 'colaborador')
    ) then
      raise exception 'No puedes asignar roles de tu nivel o superior' using errcode='42501';
    end if;
    if exists(select 1 from public.photo_admins where email=p_email)
       or exists(select 1 from public.staff_invitations where email=p_email) then
      raise exception 'La cuenta ya está autorizada o invitada' using errcode='23505';
    end if;
    insert into public.staff_invitations(email,role,invited_by)
      values (p_email,p_role,p_actor_id);
    insert into public.staff_audit(actor_id,operation,target_email,target_role)
      values (p_actor_id,'invite',p_email,p_role);
  elsif p_operation = 'revoke' then
    select user_id, role into target_id, target_role from public.photo_admins
      where email=p_email for update;
    if target_role is null then
      select role into pending_role from public.staff_invitations
        where email=p_email for update;
      target_role := pending_role;
    end if;
    if target_role is null then
      raise exception 'Cuenta inexistente' using errcode='P0002';
    end if;
    if not (
      (actor_role = 'administrador_general' and target_role in ('administrador_zoologico','colaborador'))
      or (actor_role = 'administrador_zoologico' and target_role = 'colaborador')
    ) then
      raise exception 'No puedes revocar cuentas de tu nivel o superior' using errcode='42501';
    end if;
    if target_id is not null then
      delete from public.photo_admins where user_id=target_id and role=target_role;
      insert into public.staff_audit(actor_id,operation,target_email,target_role)
        values(p_actor_id,'revoke',p_email,target_role);
    else
      delete from public.staff_invitations where email=p_email and role=target_role;
      insert into public.staff_audit(actor_id,operation,target_email,target_role)
        values(p_actor_id,'cancel_invite',p_email,target_role);
    end if;
  else
    raise exception 'Operación inválida' using errcode='22023';
  end if;
  return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.manage_staff(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.manage_staff(uuid,text,text,text) to service_role;
comment on function public.manage_staff(uuid,text,text,text)
  is 'Operaciones atómicas y jerárquicas; solo service_role tras validar Google JWT en servidor. No conceder a authenticated.';
