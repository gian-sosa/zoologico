import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const STATUS = new Set(['exito_sin_ayuda', 'exito_con_ayuda', 'fallo', 'bloqueo', 'no_iniciada'])
const DEVICES = new Set(['telefono', 'tableta', 'escritorio'])
const TASKS = {
  visitante: ['V1', 'V2', 'V3', 'V4', 'V5'],
  personal: ['P1', 'P2', 'P3', 'P4'],
}
const TARGET = { visitante: 6, personal: 4, exito: 90, bloqueos: 0, sus: 80 }
const round = x => Math.round(x * 100) / 100
const localInt = x => Number.isSafeInteger(x) && x >= 0

function requireCondition(condition, message) {
  if (!condition) throw new Error(message)
}

export function susScore(sus) {
  requireCondition(Array.isArray(sus) && sus.length === 10, 'SUS necesita exactamente 10 campos, incluidos los nulos')
  requireCondition(sus.every(x => x === null || (Number.isInteger(x) && x >= 1 && x <= 5)), 'SUS admite números enteros de 1 a 5 o null')
  if (sus.includes(null)) return null
  return sus.reduce((sum, value, index) => sum + (index % 2 === 0 ? value - 1 : 5 - value), 0) * 2.5
}

function session(record) {
  requireCondition(record && typeof record === 'object' && Object.hasOwn(TASKS, record.perfil), 'Perfil no válido')
  const visitor = record.perfil === 'visitante'
  requireCondition((visitor ? /^V0[1-6]$/ : /^P0[1-4]$/).test(record.codigo), 'Usa un código anónimo del grupo correspondiente')
  const date = new Date(record.fecha)
  requireCondition(typeof record.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.fecha)
    && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === record.fecha, 'Fecha inválida; usa AAAA-MM-DD')
  requireCondition(typeof record.revision === 'string' && /^[0-9a-f]{7,40}$/.test(record.revision), 'Registra el SHA de la revisión de ensayo (7–40 caracteres hexadecimales)')
  requireCondition(DEVICES.has(record.dispositivo), 'Dispositivo inválido')
  const ids = TASKS[record.perfil]
  requireCondition(Array.isArray(record.tareas) && record.tareas.length === ids.length, 'Completa la lista de tareas asignadas, aun si no se iniciaron')
  const seen = new Set()
  for (const task of record.tareas) {
    requireCondition(task && ids.includes(task.id) && !seen.has(task.id), 'ID de tarea duplicado o no corresponde al perfil')
    seen.add(task.id)
    requireCondition(STATUS.has(task.estado), `Estado faltante o inválido de ${task.id}`)
    requireCondition(typeof task.observacion === 'string' && task.observacion.length <= 500, `Observación inválida en ${task.id}`)
    if (task.estado === 'no_iniciada') {
      requireCondition([task.segundos, task.errores, task.ayudas].every(value => value === null)
        && task.observacion.trim().length > 0, `Registra el motivo en ${task.id}; usa null para tiempo, errores y ayudas`)
    } else {
      requireCondition([task.segundos, task.errores, task.ayudas].every(localInt) && task.segundos <= 180,
        `En ${task.id} usa enteros no negativos y máximo 180 s`)
      requireCondition(!(task.estado === 'exito_sin_ayuda' && task.ayudas !== 0)
        && !(task.estado === 'exito_con_ayuda' && task.ayudas === 0), `La ayuda no coincide con el estado de ${task.id}`)
    }
  }
  return { ...record, score: susScore(record.sus) }
}

function median(values) {
  if (!values.length) return null
  const ordered = [...values].sort((a, b) => a - b)
  return (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.ceil((ordered.length - 1) / 2)]) / 2
}

function summarizeTasks(tasks) {
  const attempted = tasks.filter(task => task.estado !== 'no_iniciada')
  const unaided = attempted.filter(task => task.estado === 'exito_sin_ayuda')
  return {
    registradas: tasks.length,
    iniciadas: attempted.length,
    noIniciadas: tasks.length - attempted.length,
    exitosSinAyuda: unaided.length,
    exitoSinAyudaPct: attempted.length ? round(100 * unaided.length / attempted.length) : null,
    exitosConAyuda: attempted.filter(task => task.estado === 'exito_con_ayuda').length,
    fallos: attempted.filter(task => task.estado === 'fallo').length,
    bloqueos: attempted.filter(task => task.estado === 'bloqueo').length,
    tareasAsistidas: attempted.filter(task => task.ayudas > 0).length,
    erroresObservados: attempted.reduce((sum, task) => sum + task.errores, 0),
    medianaSegundosExitosSinAyuda: median(unaided.map(task => task.segundos)),
  }
}

function group(sessions) {
  const scores = sessions.flatMap(s => s.score === null ? [] : [s.score])
  return {
    sesiones: sessions.length,
    dispositivos: Object.fromEntries([...DEVICES].map(device => [device, sessions.filter(s => s.dispositivo === device).length])),
    tareas: summarizeTasks(sessions.flatMap(s => s.tareas)),
    sus: {
      validos: scores.length,
      incompletos: sessions.length - scores.length,
      promedio: scores.length ? round(scores.reduce((sum, x) => sum + x, 0) / scores.length) : null,
    },
  }
}

export function summarize(records) {
  requireCondition(Array.isArray(records) && records.length > 0, 'No hay sesiones reales para procesar')
  const sessions = records.map((record, i) => {
    try { return session(record) } catch (error) { throw new Error(`Registro ${i + 1}: ${error.message}`, { cause: error }) }
  })
  requireCondition(new Set(sessions.map(s => s.codigo)).size === sessions.length, 'Hay códigos anónimos duplicados')
  const revisions = [...new Set(sessions.map(s => s.revision))]
  requireCondition(revisions.length === 1, 'Procesa cada revisión por separado y usa la misma longitud de SHA en todas las sesiones')
  const visitor = group(sessions.filter(s => s.perfil === 'visitante'))
  const staff = group(sessions.filter(s => s.perfil === 'personal'))
  const total = group(sessions)
  const complete = visitor.sesiones === TARGET.visitante && staff.sesiones === TARGET.personal
    && total.sus.incompletos === 0 && total.tareas.noIniciadas === 0
  return {
    revision: revisions[0],
    fechas: [...new Set(sessions.map(s => s.fecha))].sort(),
    perfiles: { visitante: visitor, personal: staff },
    total,
    porTarea: Object.fromEntries(Object.values(TASKS).flat().map(id =>
      [id, summarizeTasks(sessions.flatMap(s => s.tareas.filter(task => task.id === id)))])),
    metas: {
      evaluables: complete,
      exitoSinAyuda: complete ? total.tareas.exitosSinAyuda * 100 >= total.tareas.iniciadas * TARGET.exito : null,
      ceroBloqueos: complete ? total.tareas.bloqueos <= TARGET.bloqueos : null,
      susPromedio: complete ? sessions.reduce((sum, s) => sum + s.score, 0) >= TARGET.sus * sessions.length : null,
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const paths = process.argv.slice(2)
    const records = await Promise.all(paths.map(async (path, i) => {
      try { return JSON.parse(await readFile(path, 'utf8')) } catch { throw new Error(`Archivo ${i + 1}: falta el archivo o no es JSON válido`) }
    }))
    console.log(JSON.stringify(summarize(records), null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
