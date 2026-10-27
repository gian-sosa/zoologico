-- Ejecutar como postgres en pruebas locales. No conserva fixtures ni modifica permisos.
begin;
do $$
declare client_role text; found integer;
begin
  insert into public.zoo_species(slug,profile,publication,visit_status)
  values('cms-security-published','{"slug":"cms-security-published","name":"Prueba pública"}','published','available'),
    ('cms-security-draft','{"slug":"cms-security-draft","name":"Prueba privada"}','draft','available');
  foreach client_role in array array['anon','authenticated'] loop
    execute 'set local role ' || quote_ident(client_role);
    select count(*) into found from public.zoo_species where slug='cms-security-published';
    if found<>1 then raise exception 'FAIL: ficha pública no visible para %',client_role; end if;
    select count(*) into found from public.zoo_species where slug='cms-security-draft';
    if found<>0 then raise exception 'FAIL: borrador visible para %',client_role; end if;
    begin
      insert into public.zoo_species(slug,profile,publication,visit_status)
        values('cms-unauthorized','{"slug":"cms-unauthorized","name":"No permitido"}','published','available');
      raise exception 'FAIL: insert permitido';
    exception when insufficient_privilege then null; end;
    begin update public.zoo_species set publication='published';raise exception 'FAIL: update permitido';
    exception when insufficient_privilege then null; end;
    begin delete from public.zoo_species;raise exception 'FAIL: delete permitido';
    exception when insufficient_privilege then null; end;
    begin insert into public.zoo_enclosures(id,number,name,status) values('cms-unauthorized',999,'No permitido','open');raise exception 'FAIL: insert de recinto permitido';
    exception when insufficient_privilege then null; end;
    begin update public.zoo_enclosures set status='maintenance';raise exception 'FAIL: update de recinto permitido';
    exception when insufficient_privilege then null; end;
    begin delete from public.zoo_enclosures;raise exception 'FAIL: delete de recinto permitido';
    exception when insufficient_privilege then null; end;
    begin insert into public.zoo_species_enclosures values('cms-security-published','cms-unauthorized');raise exception 'FAIL: insert de asociación permitido';
    exception when insufficient_privilege then null; end;
    begin update public.zoo_species_enclosures set species_slug='cms-security-published';raise exception 'FAIL: update de asociación permitido';
    exception when insufficient_privilege then null; end;
    begin delete from public.zoo_species_enclosures;raise exception 'FAIL: delete de asociación permitido';
    exception when insufficient_privilege then null; end;
    begin perform public.zoo_catalog_read(true);raise exception 'FAIL: lectura privilegiada permitida';
    exception when insufficient_privilege then null; end;
    begin perform public.zoo_catalog_change('species-delete','{"slug":"cms-security-published"}',1,null);raise exception 'FAIL: RPC de escritura permitido';
    exception when insufficient_privilege then null; end;
    begin perform * from private.zoo_catalog_audit;raise exception 'FAIL: auditoría expuesta';
    exception when insufficient_privilege then null; end;
    reset role;
  end loop;
  select count(*) into found from public.zoo_species where slug in ('cms-security-published','cms-security-draft');
  if found<>2 then raise exception 'FAIL: los intentos denegados modificaron registros'; end if;
end;
$$;
rollback;
