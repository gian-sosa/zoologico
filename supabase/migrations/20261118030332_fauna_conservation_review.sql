-- Revisión bibliográfica del 2026-11-17. Fuentes y taxonomía: conservation.data.ts.
-- Solo conservación: no cambia identidades, disponibilidad, recursos, textos ni recintos.
-- No se asignan DD/NE a ejemplares sin identificación institucional.
with reviews(slug, scientific_name, conservation_status, status_level, source_url) as (
  values
  ('vizcacha', 'Lagidium sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('alpaca', 'Vicugna pacos', 'Animal domesticado', 'domestico', 'https://agrovoc.fao.org/browse/agrovoc/en/page/c_304'),
  ('vicuna', 'Vicugna vicugna', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22956/145360542'),
  ('venado-gris', 'Cervidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('zorro-andino', 'Lycalopex culpaeus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/6929/85324366'),
  ('oso-de-anteojos', 'Tremarctos ornatus', 'Vulnerable (VU · UICN global)', 'vulnerable', 'https://www.iucnredlist.org/species/22066/123792952'),
  ('puma', 'Puma concolor', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/18868/97216466'),
  ('mono-aullador', 'Alouatta sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('gato-de-pajonal', 'Leopardus sp. · complejo de gatos del pajonal', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('otorongo', 'Panthera onca', 'Casi amenazado (NT · UICN global)', 'casi-amenazado', 'https://www.iucnredlist.org/species/15953/123791436'),
  ('mono-pichico', 'Callitrichidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('margay', 'Leopardus wiedii', 'Casi amenazado (NT · UICN global)', 'casi-amenazado', 'https://www.iucnredlist.org/species/11511/50654216'),
  ('mono-arana', 'Ateles sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('machin-negro', 'Sapajus sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('machin-blanco', 'Cebus sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('mono-fraile', 'Saimiri sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('mono-choro', 'Lagothrix sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('capibara', 'Hydrochoerus hydrochaeris', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/10300/22190005'),
  ('sajino', 'Dicotyles tajacu', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/41777/10562361'),
  ('pacarana', 'Dinomys branickii', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/6608/22199194'),
  ('aguilucho-pecho-negro', 'Geranoaetus melanoleucus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22695845/263687168'),
  ('buho-americano', 'Bubo sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('halcon-peregrino', 'Falco peregrinus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/45354964/166455186'),
  ('china-linda', 'Phalcoboenus megalopterus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22696241/263596427'),
  ('aguilucho-variable', 'Geranoaetus polyosoma', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22735520/263733083'),
  ('gallinazo-cabeza-roja', 'Cathartes aura', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22697627/131941613'),
  ('huallata', 'Oressochen melanopterus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22679972/264999409'),
  ('pato-creston', 'Lophonetta specularioides', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22680130/264979985'),
  ('yanavico', 'Plegadis ridgwayi', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22697429/154879094'),
  ('pava-carunculada', 'Crax globulosa', 'En peligro (EN · UICN global)', 'peligro', 'https://www.iucnredlist.org/species/22678537/221386350'),
  ('avestruz', 'Struthio camelus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/45020636/280828427'),
  ('cernicalo', 'Falco sp.', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('guacamayo-escarlata', 'Ara macao', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22685563/163778999'),
  ('loro-cabeza-roja', 'Psittacidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('condor-real', 'Sarcoramphus papa', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22697645/228983760'),
  ('guaman', 'Ave rapaz · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('aguilucho-garganta-blanca', 'Buteo albigula', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22695900/131937573'),
  ('aguilucho-comun', 'Accipitridae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('guacamayo-azul-amarillo', 'Ara ararauna', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22685539/131917270'),
  ('guacamayo-rojo-y-verde', 'Ara chloropterus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22685566/163776409'),
  ('loro-harinoso', 'Amazona farinosa', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/45430572/210109682'),
  ('loro-corona-amarilla', 'Amazona ochrocephala', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22686346/131919991'),
  ('loro-cachete-amarillo', 'Amazona amazonica', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22686350/131920257'),
  ('loro-mercenario', 'Amazona mercenarius', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22686354/264135693'),
  ('pavo-real', 'Pavo cristatus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22679435/154429562'),
  ('guacamayo-militaris', 'Ara militaris', 'Vulnerable (VU · UICN global)', 'vulnerable', 'https://www.iucnredlist.org/species/22685548/179407584'),
  ('faisan-plateado', 'Lophura nycthemera', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22679220/280964662'),
  ('faisan-dorado', 'Chrysolophus pictus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22679355/131874282'),
  ('pava-chillona', 'Cracidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('loro-frente-roja', 'Psittacidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('pavo-real-albino', 'Pavo cristatus · variedad blanca por verificar', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/22679435/154429562'),
  ('aguilucho', 'Accipitridae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('loro-cabeza-azul', 'Pionus menstruus', 'Preocupación menor (LC · UICN global)', 'estable', 'https://www.iucnredlist.org/species/45429607/163789519'),
  ('loro-andino', 'Psittacidae · especie por confirmar', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null),
  ('tortugas', 'Testudines · especies por confirmar', 'Sin categoría asignada: especies por identificar', 'sin-determinar', null),
  ('lagartos', 'Squamata · especies por confirmar', 'Sin categoría asignada: especies por identificar', 'sin-determinar', null),
  ('siwa', 'Identificación taxonómica pendiente', 'Sin categoría asignada: especie por identificar', 'sin-determinar', null)
), candidates as materialized (
  select s.slug, s.profile, s.version, to_jsonb(s) as before_data, r.source_url,
    s.profile || jsonb_build_object('conservationStatus', r.conservation_status, 'statusLevel', r.status_level) as next_profile
  from public.zoo_species s
  join reviews r on r.slug = s.slug and r.scientific_name = s.profile->>'scientificName'
  where (
    (s.profile->>'statusLevel' = 'sin-determinar' and s.profile->>'conservationStatus' in
      ('Pendiente de revisión', 'Por confirmar según la especie', 'Por confirmar', ''))
    or (s.slug = 'vicuna' and s.profile->>'statusLevel' = 'estable'
      and s.profile->>'conservationStatus' = 'Preocupación menor (UICN)')
  )
  and (s.profile->>'conservationStatus', s.profile->>'statusLevel')
    is distinct from (r.conservation_status, r.status_level)
), changed as (
  update public.zoo_species s
  set profile = c.next_profile, version = s.version + 1
  from candidates c
  where s.slug = c.slug and s.version = c.version and s.profile = c.profile
  returning s.slug, c.before_data, to_jsonb(s) as after_data, c.source_url
), audited as (
  insert into private.zoo_catalog_audit(actor_id, action, entity_key, before_data, after_data)
  select null, 'species-conservation-review', slug, before_data,
    after_data || jsonb_build_object('conservationReview', jsonb_build_object(
      'reviewedAt', '2026-11-17', 'sourceUrl', source_url,
      'scope', case when source_url is null then 'identity-required' else 'global' end))
  from changed
  returning entity_key
)
select count(*) as updated_species from audited;
