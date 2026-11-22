import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam } from '../src/modules/team/application/team.ts'

const original = { id: 'stable', nombre: 'Nombre', biografia: 'Biografía', ocupacion: 'Ocupación', foto_path: 'old.webp' }
const file = { name: 'new.webp' }

test('Nosotros: reintenta un guardado fallido sin repetir la subida ni borrar la foto vigente', async () => {
  const events = []
  let fails = true
  let draft = { ...original }
  let pendingFile = file
  const team = createTeam({
    uploadTeamPhoto: async () => { events.push('upload'); return 'new.webp' },
    saveTeamMember: async id => { events.push(`save:${id}`); if (fails) throw new Error('red'); return draft },
    removeTeamPhoto: async path => { events.push(`remove:${path}`); return true },
  })
  const uploaded = next => { draft = next; pendingFile = null }
  await assert.rejects(() => team.save('stable', original, draft, pendingFile, uploaded), /red/)
  assert.deepEqual(events, ['upload', 'save:stable'])
  fails = false
  assert.equal(await team.save('stable', original, draft, pendingFile, uploaded), true)
  assert.deepEqual(events, ['upload', 'save:stable', 'save:stable', 'remove:old.webp'])
})

test('Nosotros: no borra la imagen si falla la eliminación del perfil', async () => {
  const team = createTeam({
    deleteTeamMember: async () => { throw new Error('sin permiso') },
    removeTeamPhoto: async () => assert.fail('No debe eliminar una foto referenciada'),
  })
  await assert.rejects(() => team.remove(original), /sin permiso/)
})

test('Nosotros: informa de limpieza pendiente sin convertir un guardado válido en error', async () => {
  const team = createTeam({ saveTeamMember: async () => original, removeTeamPhoto: async () => false })
  assert.equal(await team.save('stable', original, { ...original, foto_path: 'new.webp' }, null, () => {}), false)
})

test('Nosotros: cancelar solo intenta retirar la foto nueva y no la original', async () => {
  const removed = []
  const team = createTeam({ removeTeamPhoto: async path => { removed.push(path); return true } })
  await team.discard(original, original)
  await team.discard({ ...original, foto_path: 'new.webp' }, original)
  assert.deepEqual(removed, ['new.webp'])
})
