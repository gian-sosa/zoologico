import { validateSpecies, validateEnclosure } from '../../../../shared/fauna.mjs'

export function catalogChange(body) {
  if (!Number.isSafeInteger(body.version) || body.version < 0) throw new Error('Versión inválida.')
  let record
  if (body.action === 'species-save') record = validateSpecies(body.record)
  else if (body.action === 'enclosure-save') record = validateEnclosure(body.record)
  else if (body.action === 'species-delete' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.record?.slug)) record = { slug: body.record.slug }
  else if (body.action === 'enclosure-delete' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.record?.id)) record = { id: body.record.id }
  else throw new Error('Acción inválida.')
  return { action: body.action, record, version: body.version }
}
