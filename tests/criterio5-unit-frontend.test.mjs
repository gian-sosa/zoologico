import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTeam } from '../src/modules/team/application/team.ts'
import { isManager, isStaff, roleLabel } from '../src/features/auth/roles.ts'
import { clearPostLoginNext, consumePostLoginNext, savePostLoginNext } from '../src/features/auth/redirect.ts'

const member = {
  id: 'personal-ficticio', nombre: 'Persona de prueba', biografia: 'Biografía de prueba',
  ocupacion: 'Ocupación de prueba', foto_path: 'original.webp',
}
const draft = { ...member, foto_path: 'borrador.webp' }

test('C5-CA1 Nosotros: reemplaza el borrador de foto y retira la vigente solo después de guardar', async () => {
  const events = []
  const photo = new File(['contenido de prueba'], 'nueva.webp', { type: 'image/webp' })
  const team = createTeam({
    uploadTeamPhoto: async file => { assert.equal(file, photo); events.push('subir'); return 'nueva.webp' },
    removeTeamPhoto: async path => { events.push(['retirar', path]); return true },
    saveTeamMember: async (id, values, existing) => { events.push(['guardar', id, values.foto_path, existing]); return values },
  })
  const ok = await team.save(member.id, member, draft, photo, next => events.push(['conservar', next.foto_path]))
  assert.equal(ok, true)
  assert.deepEqual(events, [
    'subir', ['retirar', 'borrador.webp'], ['conservar', 'nueva.webp'],
    ['guardar', 'personal-ficticio', 'nueva.webp', true], ['retirar', 'original.webp'],
  ])
  assert.equal(draft.foto_path, 'borrador.webp')
})

test('C5-CA1 Nosotros: una foto que no se pudo subir no inicia guardado ni elimina objetos', async () => {
  const cause = new Error('No se pudo subir')
  const team = createTeam({
    uploadTeamPhoto: async () => { throw cause },
    saveTeamMember: async () => assert.fail('No guarda un borrador con subida fallida'),
    removeTeamPhoto: async () => assert.fail('No retira una foto ante un fallo de subida'),
  })
  const photo = new File(['contenido de prueba'], 'nueva.webp', { type: 'image/webp' })
  await assert.rejects(team.save(member.id, member, draft, photo, () => assert.fail('No se produjo una subida')), error => error === cause)
})

test('C5-CA1 autenticación: pertenecer al personal no concede funciones de administrador', () => {
  for (const [role, staff, manager, label] of [
    ['administrador_general', true, true, 'Administrador General'],
    ['administrador_zoologico', true, true, 'Administrador del Zoológico'],
    ['colaborador', true, false, 'Colaborador'],
    ['visitante', false, false, 'Visitante'],
  ]) {
    assert.equal(isStaff(role), staff, role)
    assert.equal(isManager(role), manager, role)
    assert.equal(roleLabel(role), label, role)
  }
})

test('C5-CA1 autenticación: almacenamiento de sesión bloqueado no interrumpe manejo de destino', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  })
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get() { throw new Error('Almacenamiento bloqueado') },
  })
  assert.doesNotThrow(() => savePostLoginNext('/explorar'))
  assert.equal(consumePostLoginNext(), null)
  assert.doesNotThrow(() => clearPostLoginNext())
})
