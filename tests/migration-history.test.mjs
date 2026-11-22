import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'

test('migraciones: versiones históricas coinciden con las ya aplicadas en Supabase', async () => {
  const files = (await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(file => file.endsWith('.sql'))
  const versions = files.map(file => file.split('_')[0])
  assert.equal(new Set(versions).size, versions.length, 'No se pueden repetir versiones de migración')
  // Versiones confirmadas con el historial remoto, sin modificar ni reaplicar SQL.
  for (const file of [
    '20261030064105_species_maintenance_status.sql',
    '20261122054054_staff_hierarchy_role_management.sql',
  ]) assert.ok(files.includes(file), `Falta la migración aplicada: ${file}`)
  for (const version of ['20261030064038', '20261122040000']) {
    assert.ok(!versions.includes(version), `Versión local incorrecta: ${version}; no debe reaplicarse como una migración nueva`)
  }
})
