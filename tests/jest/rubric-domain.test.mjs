import { describe, expect, test } from '@jest/globals'
import { documentValues, recognizablePdf } from '../../server/modules/documents/domain/document.mjs'
import { validSubmissionKey, validateClaim } from '../../server/modules/claims/domain/claim.mjs'
import { emptyClaim } from '../../shared/claims.mjs'
import { catalogChange } from '../../server/modules/catalog/domain/change.mjs'
import { validAudio } from '../../server/modules/catalog/domain/media.mjs'
import { canAssign, canRevoke, validEmail, GENERAL, ADMIN, COLLABORATOR } from '../../server/modules/staff/domain/hierarchy.mjs'

describe('Documentos', () => {
  const request = {
    name: 'Persona de prueba', institution: '', email: 'persona@example.test',
    phone: '', document_number: '', document_type: 'Solicitud',
    subject: 'Asunto de prueba', message: 'Contenido válido de la solicitud de prueba.', consent: true,
  }
  test('acepta campos válidos y normaliza el asunto', () => {
    expect(documentValues({ ...request, subject: '  Asunto de prueba  ' })).toMatchObject({ subject: 'Asunto de prueba', email: request.email })
  })
  test.each([{ consent: false }, { document_type: 'Desconocido' }, { email: 'correo' }])(
    'rechaza metadatos inválidos: %o', patch => expect(() => documentValues({ ...request, ...patch })).toThrow(),
  )
  test('reconoce la estructura PDF mínima y rechaza bytes sin cabecera o sin cierre', () => {
    expect(recognizablePdf(Buffer.from('%PDF-1.7\ncontenido\n%%EOF'))).toBe(true)
    expect(recognizablePdf(Buffer.from('texto plano'))).toBe(false)
    expect(recognizablePdf(Buffer.from('%PDF-1.7\nSin cierre'))).toBe(false)
  })
})

describe('Reclamaciones', () => {
  test('acepta una clave de envío UUID v4 y rechaza formatos inválidos', () => {
    expect(validSubmissionKey('11111111-1111-4111-8111-111111111111')).toBe(true)
    expect(validSubmissionKey('11111111-1111-1111-8111-111111111111')).toBe(false)
    expect(validSubmissionKey('')).toBe(false)
  })
  test('valida los datos del reclamo', () => {
    const valid = { ...emptyClaim(), name: 'Persona de prueba', document_number: '12345678', address: 'Dirección de prueba', email: 'persona@example.test', item_description: 'Visita de prueba', detail: 'Detalle de prueba de la reclamación', request: 'Solicito respuesta por escrito', conformity: true }
    expect(validateClaim(valid).errors).toEqual({})
    expect(validateClaim({ ...valid, conformity: false }).errors.conformity).toEqual(expect.any(String))
  })
})

describe('Catálogo', () => {
  test('rechaza una operación no reconocida', () => {
    expect(() => catalogChange({ action: 'sin-definir' })).toThrow()
  })
  test('distingue archivos de audio Ogg por su cabecera', () => {
    expect(validAudio(Buffer.concat([Buffer.from('OggS'), Buffer.alloc(28)]), 'audio/ogg')).toBe(true)
    expect(validAudio(Buffer.from('OggS'), 'audio/ogg')).toBe(false)
    expect(validAudio(Buffer.alloc(32), 'audio/ogg')).toBe(false)
  })
})

describe('Personal', () => {
  test('permite administrar solo roles inferiores', () => {
    expect(canAssign(GENERAL, ADMIN)).toBe(true)
    expect(canRevoke(ADMIN, COLLABORATOR)).toBe(true)
    expect(canRevoke(ADMIN, ADMIN)).toBe(false)
    expect(canAssign(COLLABORATOR, ADMIN)).toBe(false)
  })
  test('distingue un correo institucional de uno personal', () => {
    expect(validEmail('persona@unsch.edu.pe')).toBe(true)
    expect(validEmail('persona@example.test')).toBe(false)
  })
})
