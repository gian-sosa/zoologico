// Genera únicamente SQL local; no conecta ni escribe en la base de datos.
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'
import { createAnimal } from '../src/features/animals/profiles/profile.ts'

const baseline = 'a4eaa10'
const editableFields = ['identificationNote', 'tagline', 'description', 'stats', 'habitat', 'diet', 'facts', 'quiz']

async function profiles(source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  const module = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
  return Object.values(module)[0].map(createAnimal)
}

export async function buildEducationMigration() {
  const patches = []
  for (const file of ['birds', 'mammals', 'other']) {
    const path = `src/features/animals/profiles/${file}.ts`
    const previous = await profiles(execFileSync('git', ['show', `${baseline}:${path}`], { encoding: 'utf8' }))
    const current = await profiles(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'))
    for (const animal of current) {
      const original = previous.find(({ slug }) => slug === animal.slug)
      for (const field of editableFields) {
        if (JSON.stringify(original[field]) === JSON.stringify(animal[field])) continue
        patches.push({ slug: animal.slug, scientific_name: original.scientificName, field, previous: original[field], replacement: animal[field] })
      }
    }
  }
  return `-- Contenido educativo basado en las especies de referencia ya documentadas.
-- Solo sustituye valores originales exactos: conserva ediciones del CMS y todos
-- los recursos multimedia, categorías, nombres, estados y recintos.
-- Generado con: node scripts/build-animal-education-migration.mjs <archivo.sql>
with patches as (
  select * from jsonb_to_recordset($education$
${JSON.stringify(patches, null, 2)}
$education$::jsonb) as p(slug text, scientific_name text, field text, previous jsonb, replacement jsonb)
), replacements as (
  select s.slug, s.version, s.profile, to_jsonb(s) as before_data,
    jsonb_object_agg(p.field, p.replacement) as fields
  from public.zoo_species s
  join patches p on p.slug = s.slug
    and p.scientific_name = s.profile->>'scientificName'
    and s.profile->p.field = p.previous
  group by s.slug
), changed as (
  update public.zoo_species s
  set profile = s.profile || r.fields, version = s.version + 1
  from replacements r
  where s.slug = r.slug and s.version = r.version and s.profile = r.profile
  returning s.slug, r.before_data, to_jsonb(s) as after_data
), audited as (
  insert into private.zoo_catalog_audit(actor_id, action, entity_key, before_data, after_data)
  select null, 'species-education-review', slug, before_data, after_data from changed
  returning entity_key
)
select count(*) as updated_species from audited;
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = process.argv[2]
  if (!/^supabase[\\/]migrations[\\/]\d+_fauna_educational_profiles\.sql$/.test(output ?? '')) {
    throw new Error('Indica el archivo de migración creado con supabase migration new fauna_educational_profiles.')
  }
  await writeFile(output, await buildEducationMigration(), 'utf8')
  console.log(`SQL generado en ${output}. No se aplicaron cambios remotos.`)
}
