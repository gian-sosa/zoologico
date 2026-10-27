// Genera únicamente SQL local. Nunca conecta a Supabase ni aplica migraciones.
import { readFile, writeFile } from 'node:fs/promises'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'
import { validateEnclosure, validateSpecies } from '../shared/fauna.mjs'

const path=process.argv[2]
if(!path || !/supabase[\\/]migrations[\\/]\d+_fauna_initial_catalog\.sql$/.test(path)) throw new Error('Indica una migración vacía creada con supabase migration new fauna_initial_catalog.')
if((await readFile(path,'utf8')).trim() && !process.argv.includes('--regenerate')) throw new Error('La migración no está vacía; usa --regenerate solo para regenerar un archivo generado por este script y aún no aplicado.')
const sqlValue=value=>`'${JSON.stringify(value).replaceAll("'","''")}'::jsonb`
const enclosures=seedCatalog.enclosures.map(validateEnclosure)
const species=seedCatalog.species.map(validateSpecies)
const sql=`-- Importación inicial: 57 fichas, URLs y coordenadas conservadas.
-- Estado inicial disponible, por indicación del responsable. No sobrescribe registros existentes.
begin;
insert into public.zoo_enclosures(id,number,name,x,y,status,public_notice)
select e->>'id',(e->>'n')::integer,e->>'name',(e->'position'->>0)::numeric,(e->'position'->>1)::numeric,e->>'status',e->>'publicNotice'
from jsonb_array_elements(${sqlValue(enclosures)}) e on conflict(id) do nothing;
insert into public.zoo_species(slug,profile,publication,visit_status,public_notice)
select s->>'slug',s->'profile',s->>'publication',s->>'visitStatus',s->>'publicNotice'
from jsonb_array_elements(${sqlValue(species)}) s on conflict(slug) do nothing;
insert into public.zoo_species_enclosures(species_slug,enclosure_id)
select s->>'slug',assignment.enclosure_id from jsonb_array_elements(${sqlValue(species.map(s=>({slug:s.slug,enclosureIds:s.enclosureIds})))}) s cross join lateral jsonb_array_elements_text(s->'enclosureIds') as assignment(enclosure_id)
on conflict do nothing;
commit;
`
await writeFile(path,sql)
console.log(`SQL local generado: ${species.length} fichas y ${enclosures.length} recintos; ninguna escritura remota.`)
