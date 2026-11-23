import http from 'k6/http'
import { check, sleep } from 'k6'

// Solo lectura. localhost también puede usar una base Supabase remota:
// comprobar las variables del backend antes de ejecutar contra la aplicación.
const baseUrl = (__ENV.BASE_URL || '').replace(/\/$/, '')
const origin = /^(https?):\/\/(\[[a-f\d:]+\]|[a-z\d.-]+)(?::(\d+))?$/i.exec(baseUrl)

if (!origin) {
  throw new Error('Indica BASE_URL como origen HTTP(S), sin ruta, consulta ni credenciales.')
}

const local = ['localhost', '127.0.0.1', '[::1]'].includes(origin[2].toLowerCase())
if (!local && __ENV.ALLOW_REMOTE !== 'true') {
  throw new Error('Destino remoto bloqueado. Solo con autorización usa ALLOW_REMOTE=true.')
}

const profile = __ENV.LOAD_PROFILE || '5'
const stages = {
  '5': [
    { duration: '10s', target: 1 },
    { duration: '30s', target: 5 },
    { duration: '10s', target: 0 },
  ],
  '50': [
    { duration: '20s', target: 10 },
    { duration: '30s', target: 25 },
    { duration: '30s', target: 50 },
    { duration: '60s', target: 50 },
    { duration: '15s', target: 0 },
  ],
}

if (!Object.hasOwn(stages, profile)) {
  throw new Error('LOAD_PROFILE debe ser 5 o 50.')
}

export const options = {
  stages: stages[profile],
  maxRedirects: 0,
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '30s' }],
    http_req_duration: [{ threshold: 'p(95)<2000', abortOnFail: true, delayAbortEval: '30s' }],
    checks: ['rate==1'],
  },
}

export default function () {
  const response = http.get(`${baseUrl}/api/fauna`, {
    timeout: '10s',
    tags: { name: 'catalogo_publico' },
  })

  let catalog = null
  try {
    catalog = response.json()
  } catch {
    // HTML de la SPA o una respuesta inválida deben fallar la aceptación.
  }

  check(response, {
    'HTTP 200': result => result.status === 200,
    'catálogo válido': () =>
      Array.isArray(catalog?.species) && Array.isArray(catalog?.enclosures),
  })

  sleep(1)
}
