import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDateES } from '../src/shared/format.ts'
import { safePostLoginPath, savePostLoginNext, consumePostLoginNext } from '../src/features/auth/redirect.ts'

test('fechas: muestra timestamps de recepción en Lima y conserva fechas sin hora', () => {
  assert.match(formatDateES('2026-11-08T02:30:00.000Z'), /7 de noviembre de 2026/)
  assert.match(formatDateES('2026-11-08T12:30:00-05:00'), /8 de noviembre de 2026/)
  assert.match(formatDateES('2026-11-08'), /8 de noviembre de 2026/)
  assert.match(formatDateES('2024-02-29'), /29 de febrero de 2024/)
  for (const value of ['', 'inválida', '2026-02-29', '2026-13-01']) assert.equal(formatDateES(value), '')
})

test('login: solo permite destinos locales y conserva consultas y anclas válidas', () => {
  for (const value of [null, undefined, {}, 'https://otro.invalid', '//otro.invalid', '/\\otro.invalid', '/\n/otro.invalid', 'javascript:alert(1)']) {
    assert.equal(safePostLoginPath(value), '/administracion/panel')
  }
  assert.equal(safePostLoginPath('/explorar?recinto=12#fauna'), '/explorar?recinto=12#fauna')
})

test('login: consume el destino una vez y descarta datos caducados o manipulados', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  let stored = null
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: () => stored, setItem: (_key, value) => { stored = value }, removeItem: () => { stored = null },
  } })
  try {
    savePostLoginNext('/explorar#fauna')
    assert.equal(consumePostLoginNext(), '/explorar#fauna')
    assert.equal(consumePostLoginNext(), null)
    for (const at of [0, Date.now() + 60000, 'hoy', null]) {
      stored = JSON.stringify({ next: '/explorar', at })
      assert.equal(consumePostLoginNext(), null)
      assert.equal(stored, null)
    }
    stored = 'null'
    assert.equal(consumePostLoginNext(), null)
    stored = '{'
    assert.equal(consumePostLoginNext(), null)
    stored = JSON.stringify({ next: '//otro.invalid', at: Date.now() })
    assert.equal(consumePostLoginNext(), '/administracion/panel')
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  }
})
