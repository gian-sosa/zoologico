-- Ejecutar con tests/rf20-sql.test.mjs en una base desechable. Todo se revierte.
-- Las secuencias explícitas negativas evitan consumir numeración real del libro.
begin;
do $$
declare
  owner_uuid uuid := gen_random_uuid();
  stranger_uuid uuid := gen_random_uuid();
  general_uuid uuid := '00000000-0000-4000-8000-000000000020';
  admin_uuid uuid := gen_random_uuid();
  collaborator_uuid uuid := gen_random_uuid();
  admin_email text := admin_uuid::text || '@unsch.edu.pe';
  collaborator_email text := collaborator_uuid::text || '@unsch.edu.pe';
  member_uuid uuid := gen_random_uuid();
  document_uuid uuid := gen_random_uuid();
  claim_uuid uuid := gen_random_uuid();
  submission_uuid uuid := gen_random_uuid();
  found integer;
  i integer;
begin
  insert into auth.users (id, aud, role, email, is_anonymous, email_confirmed_at)
    values (owner_uuid, 'authenticated', 'authenticated', owner_uuid::text || '@example.test', true, null),
           (stranger_uuid, 'authenticated', 'authenticated', stranger_uuid::text || '@example.test', true, null),
           (admin_uuid, 'authenticated', 'authenticated', admin_email, false, now()),
           (collaborator_uuid, 'authenticated', 'authenticated', collaborator_email, false, now());
  insert into auth.identities(user_id, provider) values (admin_uuid, 'google'), (collaborator_uuid, 'google');

  if has_function_privilege('anon', 'public.manage_staff(uuid,text,text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.manage_staff(uuid,text,text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.manage_staff(uuid,text,text,text)', 'EXECUTE') then
    raise exception 'FAIL RF20-CA4: permisos de ejecución de manage_staff incorrectos';
  end if;
  raise notice 'PASS: RF20-CA4 — ejecución de manage_staff reservada al servidor';

  set local role service_role;
  perform public.manage_staff(general_uuid, 'invite', admin_email, 'administrador_zoologico');
  insert into public.photo_admins(user_id, email, role)
    values (admin_uuid, admin_email, 'administrador_zoologico');
  perform public.manage_staff(admin_uuid, 'invite', collaborator_email, 'colaborador');
  insert into public.photo_admins(user_id, email, role)
    values (collaborator_uuid, collaborator_email, 'colaborador');

  insert into public.nosotros(id, nombre, biografia, ocupacion, foto_path)
    values (member_uuid, 'Persona de prueba', 'Biografía de prueba.', 'Cuidador', member_uuid::text || '.webp');
  insert into public.discount_requests(id, owner_id, name, email, document_type, subject, message, consent_at)
    values (document_uuid, owner_uuid, 'Prueba local', 'prueba@example.test', 'Solicitud', 'Asunto ficticio', 'Contenido ficticio para verificar permisos.', now());
  insert into public.consumer_claims(id, sequence_number, submission_key, payload_hash, details, provider)
    overriding system value values (claim_uuid, -901, submission_uuid, repeat('a', 64),
    '{"name":"Prueba","document_number":"12345678","address":"Dirección ficticia","kind":"Reclamo","detail":"Detalle ficticio","request":"Pedido ficticio","conformity":true}', '{}');
  begin
    insert into public.consumer_claims(sequence_number, submission_key, payload_hash, details, provider)
      overriding system value select -903, submission_key, payload_hash, details, provider
      from public.consumer_claims where id = claim_uuid;
    raise exception 'FAIL: idempotencia ausente';
  exception when unique_violation then null;
  end;
  begin
    update public.consumer_claims set details = '{}' where id = claim_uuid;
    raise exception 'FAIL: service_role pudo modificar la hoja original';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.consumer_claims where id = claim_uuid;
    raise exception 'FAIL: service_role pudo borrar una reclamación';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS: RF20-CA3 — hoja original inmutable para el rol de servicio e idempotencia';
  for i in 1..9 loop
    insert into public.discount_requests(owner_id, name, email, document_type, subject, message, consent_at)
      values (owner_uuid, 'Prueba local', 'prueba@example.test', 'Solicitud', 'Asunto ficticio', 'Contenido ficticio para verificar cuotas.', now());
  end loop;
  begin
    insert into public.discount_requests(owner_id, name, email, document_type, subject, message, consent_at)
      values (owner_uuid, 'Prueba local', 'prueba@example.test', 'Solicitud', 'Asunto ficticio', 'Contenido ficticio para verificar cuotas.', now());
    raise exception 'FAIL: cuota de documentos no aplicada' using errcode = 'P0002';
  exception when raise_exception then null;
  end;

  reset role;
  set local role anon;
  select count(*) into found from public.nosotros where id = member_uuid;
  if found <> 1 then raise exception 'FAIL: público no puede leer Nosotros'; end if;
  begin
    delete from public.nosotros where id = member_uuid;
    raise exception 'FAIL: público puede borrar perfiles';
  exception when insufficient_privilege then null;
  end;
  perform price from public.tariff_overrides;
  begin
    perform id from public.consumer_claims;
    raise exception 'FAIL: público lee reclamaciones';
  exception when insufficient_privilege then null;
  end;
  begin
    perform id from public.discount_requests;
    raise exception 'FAIL: público lee documentos';
  exception when insufficient_privilege then null;
  end;

  reset role;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', stranger_uuid, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  set local role authenticated;
  update public.nosotros set nombre = 'No autorizado' where id = member_uuid;
  get diagnostics found = row_count;
  if found <> 0 then raise exception 'FAIL: visitante editó Nosotros'; end if;
  delete from public.nosotros where id = member_uuid;
  get diagnostics found = row_count;
  if found <> 0 then raise exception 'FAIL: visitante eliminó Nosotros'; end if;
  select count(*) into found from public.discount_requests where id = document_uuid;
  if found <> 0 then raise exception 'FAIL: visitante lee datos personales'; end if;
  select count(*) into found from public.consumer_claims where id = claim_uuid;
  if found <> 0 then raise exception 'FAIL: visitante lee reclamaciones'; end if;
  begin
    insert into public.photo_admins(user_id) values (stranger_uuid);
    raise exception 'FAIL: visitante se dio permisos de administrador';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.tariff_overrides(id, price) values ('adulto', 999);
    raise exception 'FAIL: visitante modificó tarifas';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.nosotros(nombre, biografia, ocupacion, foto_path)
      values ('No autorizado', 'Biografía', 'Ocupación', gen_random_uuid()::text || '.webp');
    raise exception 'FAIL: visitante publicó un perfil';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', collaborator_uuid, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  if private.is_admin() then raise exception 'FAIL RF20-CA1: colaborador reconocido como administrador'; end if;
  select count(*) into found from public.consumer_claims where id = claim_uuid;
  if found <> 0 then raise exception 'FAIL RF20-CA1: colaborador puede leer la hoja'; end if;
  raise notice 'PASS: RF20-CA1 — sin sesión, visitante y colaborador no leen la hoja';

  perform set_config('request.jwt.claims', jsonb_build_object('sub', general_uuid, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  select count(*) into found from public.consumer_claims where id = claim_uuid;
  if found <> 1 then raise exception 'FAIL RF20-CA2: Administrador General no lee la hoja'; end if;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', admin_uuid, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  if not private.is_admin() then raise exception 'FAIL: membresía no reconocida'; end if;
  insert into public.nosotros(id, nombre, biografia, ocupacion, foto_path)
    values (member_uuid, 'Nombre editado', 'Biografía editada', 'Veterinario', member_uuid::text || '.webp')
    on conflict (id) do update set id = excluded.id, nombre = excluded.nombre,
      biografia = excluded.biografia, ocupacion = excluded.ocupacion, foto_path = excluded.foto_path;
  if not exists (select 1 from public.nosotros where id = member_uuid and nombre = 'Nombre editado') then
    raise exception 'FAIL: administrador no puede guardar Nosotros';
  end if;
  begin
    update public.nosotros set nombre = ' ' where id = member_uuid;
    raise exception 'FAIL: nombre vacío aceptado';
  exception when check_violation then null;
  end;
  delete from public.nosotros where id = member_uuid;
  get diagnostics found = row_count;
  if found <> 1 then raise exception 'FAIL: administrador no puede eliminar Nosotros'; end if;
  select count(*) into found from public.discount_requests where id = document_uuid;
  if found <> 1 then raise exception 'FAIL: administrador no lee documentos'; end if;
  select count(*) into found from public.consumer_claims where id = claim_uuid;
  if found <> 1 then raise exception 'FAIL RF20-CA2: Administrador del Zoológico no lee la hoja'; end if;
  raise notice 'PASS: RF20-CA2 — ambos niveles administrativos leen la hoja';
  insert into public.tariff_overrides(id, price) values ('adulto', 7)
    on conflict (id) do update set id = excluded.id, price = excluded.price;
  if not exists (select 1 from public.tariff_overrides where id = 'adulto' and price = 7) then
    raise exception 'FAIL: upsert administrativo no funciona';
  end if;
  delete from public.tariff_overrides where id = 'adulto';
  reset role;
  if exists (select 1 from storage.buckets where id = 'request-documents' and public) then
    raise exception 'FAIL: bucket público';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage'
    and policyname = 'admin_reads_request_documents' and qual like '%d.attachment_path = objects.name%') then
    raise exception 'FAIL: política de adjuntos no correlacionada con el objeto';
  end if;
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('photo_admins','tariff_overrides','nosotros','discount_requests','consumer_claims') and not c.relrowsecurity) then
    raise exception 'FAIL: tabla sin RLS';
  end if;
  if to_regclass('public.visitor_photos') is not null or exists (select 1 from storage.buckets where id = 'visitor-photos') then
    raise exception 'FAIL: Blog no fue retirado';
  end if;
  if not exists (select 1 from storage.buckets where id = 'nosotros' and public and file_size_limit = 307200) then
    raise exception 'FAIL: bucket de Nosotros incorrecto';
  end if;
  raise notice 'PASS: Nosotros, roles, privacidad, cuotas, tarifas, idempotencia, retención y almacenamiento';
end;
$$;
rollback;
