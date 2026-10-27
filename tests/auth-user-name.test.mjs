import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getUserFullName } from '../src/features/auth/user-name.ts'

test('muestra full_name del perfil y no el correo', () => {
  assert.equal(getUserFullName({ email: 'cuenta@example.test', user_metadata: { full_name: 'María Elena Pérez García', name: 'Otro nombre' } }), 'María Elena Pérez García')
})

test('admite name de Google si full_name está ausente o vacío', () => {
  assert.equal(getUserFullName({ user_metadata: { name: 'José Luis Mendoza' } }), 'José Luis Mendoza')
  assert.equal(getUserFullName({ user_metadata: { full_name: '  ', name: 'José Luis Mendoza' } }), 'José Luis Mendoza')
})

test('combina nombres y apellidos cuando se proporcionan por separado', () => {
  assert.equal(getUserFullName({ user_metadata: { given_name: 'Ana María', family_name: 'López Torres' } }), 'Ana María López Torres')
  assert.equal(getUserFullName({ user_metadata: { first_name: 'Luis', last_name: 'García' } }), 'Luis García')
})

test('normaliza espacios y descarta metadatos de nombre no textuales', () => {
  assert.equal(getUserFullName({ user_metadata: { full_name: '  Ana   María\nLópez  ' } }), 'Ana María López')
  assert.equal(getUserFullName({ user_metadata: { full_name: {}, name: 123, given_name: 'Ana', family_name: 'López' } }), 'Ana López')
})

test('sin nombre muestra Administrador, nunca infiere un nombre del correo', () => {
  for (const user of [null, undefined, {}, { user_metadata: {} }, { email: 'cuenta@example.test', user_metadata: { full_name: ' ', name: false } }]) {
    assert.equal(getUserFullName(user), 'Administrador')
  }
})
