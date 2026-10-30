import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'

export function tariffsController(resolve) { return async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  const fail = (status, error) => res.status(status).json({ error })
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return fail(405, 'Método no permitido.') }
  const services = resolve(req.headers.authorization)
  if (!services) return fail(503, 'Falta configurar Supabase para las tarifas.')
  try {
    const user = await services.identity.user(req.headers.authorization, 'Necesitas una sesión válida.', 'La sesión expiró. Recarga la página.')
    if (!req.headers['content-type']?.startsWith('application/json')) return fail(415, 'Se esperaba JSON.')
    const bytes = await readBody(req, 4096)
    let input
    try { input = JSON.parse(bytes.toString('utf8')) } catch { return fail(400, 'JSON inválido.') }
    return res.status(200).json(await services.tariffs.change(input, user))
  } catch (error) {
    if (error.isApplicationFailure) return fail(failureStatus(error), error.message)
    if (error.code === '42501') return fail(403, 'Solo el personal autorizado puede modificar tarifas.')
    console.error('Tariff operation failed', error?.code ?? 'unknown')
    return fail(500, 'No se pudo confirmar el cambio de tarifas.')
  }
} }
