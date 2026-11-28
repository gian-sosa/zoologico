
import { describe, test, expect } from '@jest/globals'
import { tariffChange } from '../../server/modules/tariffs/domain/tariff.mjs'

describe('Módulo de tarifas', () => {
  test('Acepta una tarifa válida', () => {
    expect(tariffChange({
      action: 'save',
      id: 'adulto',
      price: 8
    }).price).toBe(8)
  })

  test('Rechaza precios negativos', () => {
    expect(() => tariffChange({
      action: 'save',
      id: 'adulto',
      price: -5
    })).toThrow('Tarifa inválida.')
  })

  test('Permite una entrada gratuita', () => {
    expect(tariffChange({
      action: 'save',
      id: 'ninos',
      price: 0
    }).price).toBe(0)
  })

  test('Rechaza identificadores inexistentes', () => {
    expect(() => tariffChange({
      action: 'save',
      id: 'inexistente',
      price: 10
    })).toThrow('Tarifa inválida.')
  })
})
