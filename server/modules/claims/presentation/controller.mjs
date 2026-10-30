import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'

export function claimsController({ settings, resolve }) { return async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const fail = (status, error, errors) => res.status(status).json({ error, errors })
  const setup = settings()
  if (req.method === 'GET') return res.status(200).json(setup)
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fail(405, 'Método no permitido.') }
  if (!setup.ready) return fail(503, 'El libro virtual aún no está habilitado. Contacta al establecimiento para presentar tu reclamación por otro medio.')
  if (!req.headers['content-type']?.startsWith('application/json')) return fail(415, 'Formato de envío inválido.')
  try {
    const bytes = await readBody(req, 64 * 1024, 'La presentación supera el tamaño permitido.')
    let input
    try { input = JSON.parse(bytes.toString('utf8')) } catch { return fail(400, 'No se pudo leer la presentación.') }
    return res.status(201).json(await resolve().submit(input, setup.provider))
  } catch (error) {
    if (error.isApplicationFailure) return fail(failureStatus(error), error.message, error.errors)
    console.error('Claim registration failed', error?.code ?? 'unknown')
    return fail(500, 'No se pudo confirmar el registro. Reintenta sin modificar los datos para evitar duplicados.')
  }
} }
