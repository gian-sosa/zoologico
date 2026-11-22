alter table public.zoo_species
  drop constraint zoo_species_visit_status_check,
  add constraint zoo_species_visit_status_check
    check (visit_status in ('available', 'unavailable', 'maintenance'));
