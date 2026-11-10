import assert from 'node:assert/strict'
import { test } from 'node:test'
import { VISITOR_VOICES } from '../src/features/zoo/visitor-voices.ts'

test('voces: la encuesta aporta testimonios completos, con autor y cita reales', () => {
  assert.equal(VISITOR_VOICES.length, 10)
  const names = new Set()
  for (const { name, quote } of VISITOR_VOICES) {
    assert.match(name, /\S+\s\S+\s\S+/, 'El registro debe incluir nombre y por lo menos un apellido')
    assert.ok(quote.trim().length > 60, 'Cita demasiado corta')
    assert.match(quote, /[.!]$/, 'La cita debe terminar en punto o exclamación')
    names.add(name)
  }
  assert.equal(names.size, VISITOR_VOICES.length, 'Sin autores repetidos')
  assert.equal(VISITOR_VOICES.some((voice) => voice.quote.includes('La Totorilla')), true)
})
