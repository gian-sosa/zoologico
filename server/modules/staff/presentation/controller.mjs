import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'

const reject = (res, code, message) => res.status(code).json({ error: message })
const parse = async req => {
  if (!req.headers['content-type']?.startsWith('application/json')) return null
  try {
    const raw = await readBody(req, 2048)
    const data = JSON.parse(raw.toString('utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch { return null }
}

export function staffController(resolve) {
  function handler(activation) {
    return async (req, res) => {
      const methods = activation ? ['POST'] : ['GET', 'POST', 'DELETE']
      if (!methods.includes(req.method)) {
        res.setHeader('Allow', methods.join(', '))
        return reject(res, 405, 'Método no permitido.')
      }
      const services = resolve()
      if (!services) return reject(res, 503, 'El servicio de personal no está configurado.')
      try {
        const user = await services.identity.user(req.headers.authorization)
        let response
        if (activation) response = await services.staff.activate(user)
        else if (req.method === 'GET') response = await services.staff.list(user)
        else if (req.method === 'POST') {
          const input = await parse(req)
          if (!input) return reject(res, 400, 'Se requiere un JSON válido.')
          response = await services.staff.invite(user, input)
        } else {
          response = await services.staff.revoke(user, new URL(req.url, 'https://local.invalid').searchParams.get('email'))
        }
        return res.status(200).json(response)
      } catch (error) {
        if (error.isApplicationFailure) {
          const status = failureStatus(error)
          return reject(res, status, status === 401 ? 'Se requiere una sesión válida.' : error.message)
        }
        console.error('Staff management failed', error?.code ?? 'unknown')
        return reject(res, 500, 'No se pudo completar la gestión del personal.')
      }
    }
  }
  return { manage: handler(false), activate: handler(true) }
}
