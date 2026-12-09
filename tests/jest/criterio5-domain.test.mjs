import { describe, expect, test } from '@jest/globals'
import { catalogChange } from '../../server/modules/catalog/domain/change.mjs'
import { validAudio } from '../../server/modules/catalog/domain/media.mjs'
import { documentValues } from '../../server/modules/documents/domain/document.mjs'
import { createDocuments } from '../../server/modules/documents/application/documents.mjs'
import { createStaff } from '../../server/modules/staff/application/staff.mjs'
import { createIdentity } from '../../server/core/auth/identity.mjs'
import { tariffChange, TARIFF_IDS } from '../../server/modules/tariffs/domain/tariff.mjs'
import { claimEmail, claimSheetEntries, emptyClaim, validateClaim } from '../../shared/claims.mjs'
import { validateSpecies, visitState } from '../../shared/fauna.mjs'

const enclosure = { id: 'recinto-norte', n: 999, name: '  Recinto norte  ', position: [1920, 1080], status: 'open' }
const draftSpecies = {
  slug: 'especie-prueba', publication: 'draft', visitStatus: 'maintenance', enclosureIds: [enclosure.id],
  profile: {
    slug: 'especie-prueba', name: 'Especie de prueba', description: 'Descripción sintética',
    statusLevel: 'sin-determinar', accentHex: '#000000', accentSoftHex: '#ffffff',
    habitat: [], diet: [], stats: [], facts: [], quiz: [],
  },
}

describe('C5-CA1: catálogo y recintos', () => {
  test('permite un borrador incompleto y mantiene el mantenimiento declarado aun con un recinto abierto', () => {
    const saved = catalogChange({ version: 0, action: 'species-save', record: draftSpecies }).record
    expect(saved.profile.heroImage).toBe('')
    expect(saved.profile.quiz).toEqual([])
    expect(visitState(saved, [enclosure])).toBe('maintenance')
    expect(() => validateSpecies({ ...draftSpecies, publication: 'published' })).toThrow(/imagen principal/)
  })

  test('valida la esquina y el número máximo del mapa sin compartir el arreglo de posiciones', () => {
    const saved = catalogChange({ version: 1, action: 'enclosure-save', record: enclosure }).record
    expect(saved).toEqual({ ...enclosure, name: 'Recinto norte', publicNotice: '' })
    expect(saved.position).not.toBe(enclosure.position)
    expect(catalogChange({ version: 1, action: 'enclosure-save', record: { ...enclosure, n: 1, position: null } }).record.position).toBeNull()
    expect(() => catalogChange({ version: 1, action: 'enclosure-save', record: { ...enclosure, position: [1920, 1081] } })).toThrow(/Coordenadas/)
    expect(() => catalogChange({ version: 1, action: 'enclosure-save', record: { ...enclosure, n: 1000 } })).toThrow(/Identificador o número/)
  })

  test.each([['species-delete', 'slug'], ['enclosure-delete', 'id']])('delimita el registro de %s al identificador', (action, key) => {
    const version = Number.MAX_SAFE_INTEGER
    expect(catalogChange({ action, version, record: { [key]: 'item-1', name: 'No se conserva' } }))
      .toEqual({ action, version, record: { [key]: 'item-1' } })
    expect(() => catalogChange({ action, version: version + 1, record: { [key]: 'item-1' } })).toThrow(/Versión/)
    expect(() => catalogChange({ action, version: 0, record: { [key]: 'Item no válido' } })).toThrow(/Acción/)
  })

  test('reconoce MP3 por ambas cabeceras y WAV solo con firma y longitud mínimas', () => {
    expect(validAudio(Buffer.concat([Buffer.from('ID3'), Buffer.alloc(29)]), 'audio/mpeg')).toBe(true)
    expect(validAudio(Buffer.concat([Buffer.from([255, 224]), Buffer.alloc(30)]), 'audio/mpeg')).toBe(true)
    const wav = Buffer.concat([Buffer.from('RIFF0000WAVE'), Buffer.alloc(20)])
    expect(validAudio(wav, 'audio/wav')).toBe(true)
    expect(validAudio(wav.subarray(0, 31), 'audio/wav')).toBe(false)
    expect(validAudio(Buffer.concat([Buffer.from('RIFF0000DATA'), Buffer.alloc(20)]), 'audio/wav')).toBe(false)
  })
})

const document = {
  name: 'Persona de prueba', institution: '', email: 'persona@example.test', phone: '',
  document_number: '', subject: 'Asunto', message: 'm'.repeat(4000), document_type: 'Solicitud', consent: true,
}

describe('C5-CA1: documentos y reclamaciones', () => {
  test('acepta el máximo del mensaje documental y no convierte tipos incorrectos', () => {
    expect(documentValues(document).message).toHaveLength(4000)
    expect(() => documentValues({ ...document, message: document.message + 'm' })).toThrow(/longitud/)
    expect(() => documentValues({ ...document, phone: 1234 })).toThrow(/Faltan datos/)
    expect(() => documentValues({ ...document, subject: 'Asun\0to' })).toThrow(/contenido/)
  })

  test('si falla Storage después de reservar, conserva la reserva sin confirmar recepción', async () => {
    const events = []
    const cause = new Error('Storage no disponible')
    const now = '2026-01-02T01:00:00Z'
    const useCases = createDocuments({
      repository: {
        reserve: async row => events.push(['reserve', row.attachment_path, row.submission_status, row.consent_at]),
        upload: async path => { events.push(['upload', path]); throw cause },
        receive: async id => events.push(['receive', id]),
      },
      newId: () => 'id-local', now: () => now,
    })
    await expect(useCases.submit(document, Buffer.from('%PDF-1.7\n%%EOF'), { id: 'persona-local' })).rejects.toBe(cause)
    expect(events).toEqual([['reserve', 'persona-local/id-local.pdf', 'uploading', now], ['upload', 'persona-local/id-local.pdf']])
  })

  test('consumidor menor: la respuesta y la copia usan los datos del representante, con monto en el límite', () => {
    const details = {
      ...emptyClaim(), name: 'Persona de prueba', document_number: '12345678', address: 'Domicilio de prueba',
      item_description: 'Visita al zoológico', detail: 'Detalle de prueba del caso', request: 'Enviar respuesta',
      email: 'persona@example.test', is_minor: true, guardian_name: 'Representante de prueba',
      guardian_address: 'Domicilio de prueba', guardian_email: '  representante@example.test  ',
      amount: '999999999.99', incident_date: '2024-02-29', conformity: true,
    }
    const { errors, value } = validateClaim(details)
    expect(errors).toEqual({})
    expect(claimEmail(value)).toBe('representante@example.test')
    expect(claimSheetEntries(value).find(field => field.key === 'guardian_email')?.value).toBe('representante@example.test')
    expect(claimSheetEntries(value).find(field => field.key === 'is_minor')?.value).toBe('Sí')
    expect(validateClaim({ ...details, amount: '1000000000.00' }).errors.amount).toEqual(expect.any(String))
    expect(validateClaim({ ...details, guardian_email: '' }).errors.guardian_email).toEqual(expect.any(String))
  })
})

describe('C5-CA1: tarifas, personal y autenticación', () => {
  test('un lote de seis tarifas acepta el máximo monetario y descarta campos ajenos', () => {
    const tariffs = TARIFF_IDS.map((id, i) => ({ id, price: i === 0 ? 999 : i / 100, extra: 'no persistir' }))
    expect(tariffChange({ action: 'save-many', tariffs }))
      .toEqual({ action: 'save-many', tariffs: tariffs.map(({ id, price }) => ({ id, price })) })
    expect(() => tariffChange({ action: 'save-many', tariffs: [...tariffs, tariffs[0]] })).toThrow(/Tarifa inválida/)
    expect(() => tariffChange({ action: 'save', id: 'adulto', price: Infinity })).toThrow(/Tarifa inválida/)
  })

  test('restablece sin duplicar identificadores y rechaza solicitudes sin arreglo', () => {
    expect(tariffChange({ action: 'reset', ids: ['adulto', 'park-auto', 'adulto'] }))
      .toEqual({ action: 'reset', ids: ['adulto', 'park-auto'] })
    expect(() => tariffChange({ action: 'reset', ids: 'adulto' })).toThrow(/Tarifa inválida/)
  })

  test('la invitación caduca justo en el vencimiento y se acepta un instante antes', async () => {
    const expires = '2026-01-02T00:00:00Z'
    const validUser = { id: 'fixture', email: '  Persona@unsch.edu.pe ', email_confirmed_at: expires,
      app_metadata: { providers: ['email', 'google'] } }
    const events = []
    const repository = {
      member: async () => null,
      invitation: async email => { events.push(['invitation', email]); return { expires_at: expires, role: 'colaborador' } },
      activate: async (id, email, role) => { events.push(['activate', id, email, role]); return { role } },
    }
    await expect(createStaff({ repository, now: () => Date.parse(expires) }).activate(validUser))
      .rejects.toMatchObject({ kind: 'forbidden' })
    expect(events).toEqual([['invitation', 'persona@unsch.edu.pe']])
    await expect(createStaff({ repository, now: () => Date.parse(expires) - 1 }).activate(validUser))
      .resolves.toEqual({ role: 'colaborador' })
    expect(events.at(-1)).toEqual(['activate', 'fixture', 'persona@unsch.edu.pe', 'colaborador'])
  })

  test('la identidad distingue ausencia de sesión de sesión vencida y conserva el usuario verificado', async () => {
    const received = []
    const actor = { id: 'usuario-ficticio' }
    const identity = createIdentity({ auth: { getUser: async token => {
      received.push(token)
      return token === 'sesion-ficticia' ? { data: { user: actor }, error: null }
        : { data: { user: null }, error: new Error('sesión vencida') }
    } } })
    await expect(identity.user(undefined, 'Inicia sesión')).rejects.toMatchObject({ kind: 'unauthenticated', message: 'Inicia sesión' })
    expect(received).toEqual([])
    await expect(identity.user('Bearer vencida', undefined, 'Renueva sesión')).rejects.toMatchObject({ kind: 'unauthenticated', message: 'Renueva sesión' })
    await expect(identity.user('Bearer sesion-ficticia')).resolves.toBe(actor)
    expect(received).toEqual(['vencida', 'sesion-ficticia'])
  })
})
