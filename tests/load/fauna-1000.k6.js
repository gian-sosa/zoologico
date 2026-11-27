import http from 'k6/http'
import { check, sleep } from 'k6'

// Solo lectura. No evita la caché ni garantiza que producción soporte esta carga.
const baseUrl = (__ENV.BASE_URL || '').replace(/\/$/, '')
const origin = /^(https?):\/\/(\[[a-f\d:]+\]|[a-z\d.-]+)(?::(\d+))?$/i.exec(baseUrl)

if (!origin) {
  throw new Error('Indica BASE_URL como origen HTTP(S), sin ruta, consulta ni credenciales.')
}

// También localhost puede estar conectado a Supabase productivo.
if (__ENV.CONFIRM_PRODUCTION !== 'true') {
  throw new Error('Requiere CONFIRM_PRODUCTION=true: puede afectar producción.')
}

const profile = __ENV.LOAD_PROFILE || '1000'
const profiles = {
  '500': [
    { duration: '30s', target: 50 },
    { duration: '30s', target: 250 },
    { duration: '30s', target: 500 },
    { duration: '1m', target: 500 },
    { duration: '15s', target: 0 },
  ],
  '1000': [
    { duration: '30s', target: 50 },
    { duration: '30s', target: 250 },
    { duration: '30s', target: 500 },
    { duration: '30s', target: 1000 },
    { duration: '1m', target: 1000 },
    { duration: '15s', target: 0 },
  ],
}

if (!Object.hasOwn(profiles, profile)) {
  throw new Error('LOAD_PROFILE debe ser 500 o 1000.')
}

export const options = {
  stages: profiles[profile],
  thresholds: {
    http_req_failed: [{
      threshold: 'rate<0.01',
      abortOnFail: true,
      delayAbortEval: '15s',
    }],
    http_req_duration: [{
      threshold: 'p(95)<2000',
      abortOnFail: true,
      delayAbortEval: '15s',
    }],
    checks: [{
      threshold: 'rate>0.99',
      abortOnFail: true,
      delayAbortEval: '15s',
    }],
  },
}

export default function () {
  const response = http.get(`${baseUrl}/api/fauna`, {
    timeout: '10s',
    redirects: 0,
    tags: { name: 'fauna_publica' },
  })

  let catalog = null
  try {
    catalog = response.json()
  } catch {
    // HTML de respaldo o JSON inválido no constituyen un catálogo válido.
  }

  check(response, {
    'HTTP 200': result => result.status === 200,
    'catálogo válido': () =>
      Array.isArray(catalog?.species) && Array.isArray(catalog?.enclosures),
  })

  sleep(1)
}
