import http from 'k6/http'
import exec from 'k6/execution'
import { check, sleep } from 'k6'
import { Counter, Gauge } from 'k6/metrics'

const design = JSON.parse(open('./profiles-c8.json'))
const portText = __ENV.LAB_PORT || ''
const key = __ENV.LAB_KEY || ''
const profile = __ENV.LAB_PROFILE || 'smoke'
const summaryPath = __ENV.LAB_SUMMARY || 'c13-k6-summary.json'
const nativeSummary = __ENV.LAB_NATIVE_SUMMARY === '1'

if (!/^[1-9][0-9]{3,4}$/.test(portText) || Number(portText) < 1024 || Number(portText) > 65535) {
  throw new Error('LAB_PORT debe ser el puerto efímero autorizado (1024–65535).')
}
if (!/^[a-zA-Z0-9_-]{16,128}$/.test(key)) throw new Error('Falta la clave efímera LAB_KEY.')
if (__ENV.BASE_URL || __ENV.HTTP_PROXY || __ENV.HTTPS_PROXY || __ENV.ALL_PROXY
  || __ENV.http_proxy || __ENV.https_proxy || __ENV.all_proxy) {
  throw new Error('Laboratorio local: no usa BASE_URL ni un proxy; elimina esas variables antes de ejecutar.')
}

const base = 'http://127.0.0.1:' + portText
const headers = { 'x-totorilla-lab': key }
const counts = new Counter('lab_cache_observations')
const activeVus = new Gauge('lab_active_vus')
http.setResponseCallback(http.expectedStatuses(200))

const smoke = [{ duration: '1s', target: 1 }, { duration: '12s', target: 1 }, { duration: '1s', target: 0 }]
const baseline = [{ duration: '2s', target: 1 }, { duration: '12s', target: 1 }, { duration: '2s', target: 5 }, { duration: '12s', target: 5 }, { duration: '2s', target: 0 }]
const spike = [{ duration: '3s', target: 50 }, { duration: '15s', target: 50 }, { duration: '2s', target: 250 }, { duration: '15s', target: 250 }, { duration: '2s', target: 50 }, { duration: '15s', target: 50 }, { duration: '3s', target: 0 }]
const soakStages = duration => [{ duration: '15s', target: 50 }, { duration, target: 50 }, { duration: '10s', target: 0 }]
const exploration = Object.fromEntries([1, 5, 50, 100, 250, 500, 1000, 1500, 2000].map(level => [`explore-${level}`, [
  { duration: '5s', target: level }, { duration: '12s', target: level }, { duration: '4s', target: 0 },
]]))
const profiles = {
  smoke, baseline, spike, soak: soakStages('900s'), 'soak-short': soakStages('180s'),
  load: design.campaigns.AC05,
  ac05: design.campaigns.AC05,
  stress: design.campaigns.exploratoryMaximum,
  expansion: design.campaigns.exploratoryMaximum,
  ...exploration,
}
if (!Object.hasOwn(profiles, profile)) throw new Error('LAB_PROFILE no corresponde a una campaña permitida.')
const stages = profiles[profile]

let elapsed = 0
let previous = 0
const holdNames = Object.create(null)
const timeline = stages.map((stage, index) => {
  if (!/^\d+s$/.test(stage.duration)) throw new Error('Se requieren duraciones de etapa expresadas en segundos.')
  const duration = Number(stage.duration.slice(0, -1))
  const start = elapsed
  elapsed += duration
  let phase = index === 0 ? 'warmup' : `ramp_${stage.target}`
  if (stage.target === 0) phase = 'cooldown'
  else if (stage.target === previous) {
    const repeat = (holdNames[stage.target] || 0) + 1
    holdNames[stage.target] = repeat
    phase = repeat === 1 ? `hold_${stage.target}` : `hold_${stage.target}_${repeat}`
  }
  previous = stage.target
  return { phase, level: stage.target, hold: phase.startsWith('hold_'), start, end: elapsed }
})

const routes = {
  home: { path: '/', group: 'page' },
  explorar: { path: '/explorar', group: 'page' },
  entradas: { path: '/entradas', group: 'page' },
  fauna_alpaca: { path: '/fauna/alpaca', group: 'page' },
  asset: { path: null, group: 'asset' },
  api_fauna: { path: '/api/fauna', group: 'cache' },
  api_fauna_refresh: { path: '/api/fauna?refresh=1', group: 'origin' },
}
const itinerary = ['home', 'api_fauna', 'explorar', 'asset', 'api_fauna_refresh', 'entradas', 'fauna_alpaca', 'api_fauna', 'explorar', 'asset']
const groups = [...new Set(Object.values(routes).map(route => route.group))]
const cacheStates = ['HIT', 'MISS', 'BYPASS', 'STALE', 'EXPIRED', 'REVALIDATED', 'NONE', 'OTHER']
const thresholds = Object.create(null)

function applyThresholds(selector, abortAfter) {
  const limits = design.thresholds
  const rule = threshold => abortAfter
    ? { threshold, abortOnFail: true, delayAbortEval: `${abortAfter}s` }
    : threshold
  thresholds[`http_req_duration{${selector}}`] = [rule(limits.http_req_duration)]
  thresholds[`http_req_failed{${selector}}`] = [rule(limits.http_req_failed)]
  thresholds[`checks{${selector}}`] = [rule(limits.checks)]
  // Evita declarar aprobada una etapa que no obtuvo peticiones.
  thresholds[`http_reqs{${selector}}`] = ['count>0']
}

function expose(selector) {
  thresholds[`http_req_duration{${selector}}`] = ['p(95)>=0']
  thresholds[`http_req_failed{${selector}}`] = ['rate>=0']
  thresholds[`checks{${selector}}`] = ['rate>=0']
  thresholds[`http_reqs{${selector}}`] = ['count>=0']
}
for (const stage of timeline) {
  const selector = `phase:${stage.phase}`
  thresholds[`lab_active_vus{${selector}}`] = ['value>=0']
  if (stage.hold) {
    // Retarda el aborto de cada meseta respecto al inicio de esa meseta,
    // no respecto al inicio global de la campaña.
    applyThresholds(selector, stage.start + Math.min(8, Math.floor((stage.end - stage.start) / 2)))
    for (const group of groups) expose(`${selector},group:${group}`)
  } else expose(selector)
}
for (const group of groups) applyThresholds(`group:${group}`)
for (const endpoint of Object.keys(routes)) expose(`endpoint:${endpoint}`)
for (const cacheState of cacheStates) {
  thresholds[`lab_cache_observations{cache_state:${cacheState}}`] = ['count>=0']
  for (const group of groups) thresholds[`lab_cache_observations{cache_state:${cacheState},group:${group}}`] = ['count>=0']
}

export const options = {
  scenarios: { lab_c13: { executor: 'ramping-vus', startVUs: 0, stages, gracefulStop: '6s', gracefulRampDown: '6s' } },
  setupTimeout: '6s',
  maxRedirects: 0,
  noCookiesReset: false,
  discardResponseBodies: false,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
  thresholds,
}

function contentType(result) {
  return (result.headers['Content-Type'] || '').toLowerCase()
}
function isAsset(path) {
  return typeof path === 'string' && /^\/assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.js$/.test(path) && !path.includes('..')
}

export function setup() {
  const probe = http.get(base + '/__c13_lab', { headers, redirects: 0, timeout: '5s', tags: { name: 'lab_handshake' } })
  let data
  try { data = probe.json() } catch { /* Rechazar contenido ajeno antes de iniciar VU. */ }
  if (probe.status !== 200 || !contentType(probe).startsWith('application/json')
    || data?.lab !== 'totorilla-c13-local' || !isAsset(data.asset)) {
    exec.test.abort('No hay un laboratorio C13 autenticado. Se bloqueó la campaña de carga.')
  }
  return { asset: data.asset, verified: true }
}

function currentStage() {
  const seconds = Math.max(0, (Date.now() - exec.scenario.startTime) / 1000)
  return timeline.find(item => seconds >= item.start && seconds < item.end)
    || timeline[timeline.length - 1]
}

function cacheState(result) {
  const observed = String(result.headers['X-C13-Cache'] || '').trim().toUpperCase()
  if (!observed) return 'NONE'
  return cacheStates.includes(observed) ? observed : 'OTHER'
}

function validContract(result, group) {
  if (result.status !== 200) return false
  const type = contentType(result)
  if (group === 'page') return type.startsWith('text/html') && typeof result.body === 'string' && /id=["']root["']/.test(result.body)
  if (group === 'asset') return /^(?:application|text)\/(?:java|ecma)script\b/.test(type)
    && typeof result.body === 'string' && result.body.length > 0 && !/^\s*</.test(result.body)
  if (!type.startsWith('application/json') || (group === 'origin' && cacheState(result) === 'HIT')) return false
  try {
    const catalog = result.json()
    return Array.isArray(catalog?.species) && Array.isArray(catalog?.enclosures)
      && catalog.species.length > 0
  } catch { return false }
}

export default function (data) {
  if (data?.verified !== true || !isAsset(data.asset)) exec.test.abort('Falta la verificación del laboratorio C13.')
  const endpoint = itinerary[exec.scenario.iterationInTest % itinerary.length]
  const route = routes[endpoint]
  const stage = currentStage()
  const tags = { name: endpoint, endpoint, group: route.group, phase: stage.phase, level: String(stage.level) }
  activeVus.add(exec.instance.vusActive, { phase: stage.phase, level: tags.level })
  const path = route.path ?? data.asset
  const result = http.get(base + path, { headers, redirects: 0, timeout: '5s', tags })
  const observed = cacheState(result)
  counts.add(1, { ...tags, cache_state: observed })
  check(result, { 'HTTP 200 y contrato': response => validContract(response, route.group) }, tags)
  sleep(1)
}

export function handleSummary(data) {
  const lines = [`C13 k6 · laboratorio 127.0.0.1 · perfil ${profile}`]
  for (const stage of timeline.filter(item => item.hold)) {
    const label = `{phase:${stage.phase}}`
    const ms = data.metrics['http_req_duration' + label]?.values || {}
    const reqs = data.metrics['http_reqs' + label]?.values?.count || 0
    const failed = data.metrics['http_req_failed' + label]?.values?.rate
    const checks = data.metrics['checks' + label]?.values?.rate
    const pct = value => Number.isFinite(value) ? (value * 100).toFixed(2) + '%' : 'sin datos'
    lines.push(`  ${stage.phase}: ${reqs} solicitudes; p95 ${reqs > 0 && Number.isFinite(ms['p(95)']) ? ms['p(95)'].toFixed(2) + ' ms' : 'sin datos'}; errores ${pct(failed)}; checks ${pct(checks)}`)
  }
  lines.push('La campaña usa datos sintéticos; no mide capacidad de producción.')
  const plain = lines.join('\n') + '\n'
  const report = JSON.stringify({
    ...data,
    lab: { id: 'totorilla-c13-local', profile, timeline, mix: { pages: 5, asset: 2, cache: 2, origin: 1 }, intervalSeconds: 1 },
  }, null, 2) + '\n'
  if (nativeSummary) {
    // The runner relays this record from --console-output; returning undefined lets k6 render natively.
    console.log('C13_SUMMARY ' + JSON.stringify({ report, plain }))
    return
  }
  return { stdout: plain, [summaryPath]: report }
}
