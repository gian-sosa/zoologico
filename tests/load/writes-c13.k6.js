// Prueba funcional acotada, no un escenario de capacidad de escritura.
import http from 'k6/http'
import { check, fail } from 'k6'
import { Counter } from 'k6/metrics'

const port = Number(__ENV.C13_WRITE_PORT)
const nonce = __ENV.C13_WRITE_NONCE || ''
const session = __ENV.C13_WRITE_SESSION || ''
const summary = __ENV.C13_WRITE_SUMMARY || ''
if (!/^[0-9]{4,5}$/.test(__ENV.C13_WRITE_PORT || '') || port < 1024 || port > 65535
  || !/^[0-9a-f]{48}$/.test(nonce) || !/^[0-9a-f]{48}$/.test(session) || !summary) {
  throw new Error('Usa la envoltura local scripts/k6-lab-writes.mjs.')
}
if (['BASE_URL', 'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy']
  .some(name => __ENV[name])) throw new Error('Este laboratorio no admite destinos ni proxies externos.')

const origin = 'http://127.0.0.1:' + port
const checkSet = new Counter('c13_write_operations')
const params = extra => ({ headers: { 'x-c13-write-nonce': nonce, ...extra }, timeout: '4s', redirects: 0 })
const submission = '10000000-0000-4000-8000-000000000131'
const claim = {
  submission_key: submission,
  details: {
    name: 'Persona sintética', address: 'Domicilio del laboratorio', document_type: 'DNI',
    document_number: '00000000', response_channel: 'Domicilio', is_minor: false,
    item_type: 'Servicio', kind: 'Reclamo', item_description: 'Visita de prueba local',
    detail: 'Ejercicio sintético en un servidor aislado.', request: 'Solo verificar la constancia.', conformity: true,
  },
}

export const options = {
  setupTimeout: '6s', maxRedirects: 0,
  scenarios: { funcional: { executor: 'shared-iterations', vus: 1, iterations: 1, maxDuration: '28s', gracefulStop: '0s' } },
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate==0'], c13_write_operations: ['count==14'], iterations: ['count==1'] },
}

export function setup() {
  http.setResponseCallback(http.expectedStatuses(200))
  const gate = http.get(origin + '/__c13_write_fixture', params({}))
  if (gate.status !== 200 || gate.json('fixture') !== 'totorilla-c13-write-only') fail('No es una instancia efímera del laboratorio de escritura.')
}

export default function () {
  const accepted = new Set()
  const boundary = 'C13-lab-multipart-fixture'
  const multipart = { Authorization: 'Bearer ' + session, 'Content-Type': 'multipart/form-data; boundary=' + boundary }
  for (let number = 1; number <= 11; number++) {
    const details = JSON.stringify({
      name: 'Persona sintética', email: 'escrituras@example.test', institution: '',
      phone: '', document_number: '', document_type: 'Solicitud', consent: true,
      subject: 'Solicitud sintética ' + number, message: 'Contenido sintético para comprobar la escritura.',
    })
    const pdf = number === 1
      ? '--' + boundary + '\r\nContent-Disposition: form-data; name="attachment"; filename="fixture.pdf"\r\n'
        + 'Content-Type: application/pdf\r\n\r\n%PDF-1.7\nDocumento sintético\n%%EOF\r\n'
      : ''
    const body = '--' + boundary + '\r\nContent-Disposition: form-data; name="details"\r\n\r\n'
      + details + '\r\n' + pdf + '--' + boundary + '--\r\n'
    const expected = number === 11 ? 429 : 201
    http.setResponseCallback(http.expectedStatuses(expected))
    const response = http.post(origin + '/api/documents', body, params(multipart))
    checkSet.add(1)
    if (expected === 201) {
      const id = response.status === 201 ? response.json('id') : null
      check(response, {
        'solicitud creada y no compartida': res => res.status === 201 && res.headers['Cache-Control'] === 'no-store',
        'solicitud tiene ID único': () => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id) && !accepted.has(id),
      })
      accepted.add(id)
    } else check(response, { 'solicitud excedente rechazada con 429': res => res.status === 429 && res.headers['Cache-Control'] === 'no-store' })
  }
  const sendClaim = data => {
    checkSet.add(1)
    return http.post(origin + '/api/claims', JSON.stringify(data), params({ 'Content-Type': 'application/json' }))
  }
  http.setResponseCallback(http.expectedStatuses(201))
  const first = sendClaim(claim)
  const replay = sendClaim(claim)
  check(first, {
    'constancia creada sin correo': res => res.status === 201 && res.json('receipt_email_status') === 'not_requested',
    'constancia no compartida': res => res.headers['Cache-Control'] === 'no-store',
  })
  check(replay, {
    'repetición devuelve el mismo código': res => res.status === 201 && first.status === 201
      && typeof first.json('code') === 'string' && res.json('code') === first.json('code'),
  })
  http.setResponseCallback(http.expectedStatuses(409))
  const conflict = sendClaim({ ...claim, details: { ...claim.details, request: 'Solicitud diferente en el mismo ejercicio.' } })
  check(conflict, { 'clave repetida con otro contenido da 409': res => res.status === 409 && res.headers['Cache-Control'] === 'no-store' })
}

export function handleSummary(data) {
  const names = ['iterations', 'http_reqs', 'checks', 'http_req_failed', 'http_req_duration', 'c13_write_operations']
  return { [summary]: JSON.stringify({ scope: 'Prueba funcional aislada, 1 VU, 14 POST; latencias no extrapolables.',
    metrics: Object.fromEntries(names.filter(name => data.metrics[name]).map(name => [name, data.metrics[name]])) }, null, 2) + '\n',
  stdout: 'Resultado sintético guardado. No es una prueba de capacidad.\n' }
}
