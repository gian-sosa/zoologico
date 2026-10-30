import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'
import { MAX_DOCUMENT_BYTES } from '../domain/document.mjs'

export function documentsController(resolve) { return async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  const fail = (status, error) => res.status(status).json({ error })
  if (!['POST', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'POST, DELETE')
    return fail(405, 'Método no permitido.')
  }
  const services = resolve()
  if (!services) return fail(503, 'Mesa de Partes aún no está configurada.')
  const { documents, identity } = services
  try {
    const user = await identity.user(req.headers.authorization, 'Necesitas una sesión válida.', 'La sesión expiró. Recarga la página.')
    if (req.method === 'DELETE') {
      const id = new URL(req.url, 'https://local.invalid').searchParams.get('id')
      if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return fail(400, 'Identificador inválido.')
      return res.status(200).json(await documents.remove(id, user))
    }
    const contentType = req.headers['content-type'] ?? ''
    if (!contentType.startsWith('multipart/form-data;')) return fail(415, 'Formato de envío inválido.')
    const input = await readBody(req, MAX_DOCUMENT_BYTES + 64 * 1024, 'El adjunto supera los 3 MB.')
    let form, details
    try {
      form = await new Response(input, { headers: { 'Content-Type': contentType } }).formData()
      details = JSON.parse(form.get('details'))
      if (!details || typeof details !== 'object' || Array.isArray(details)) throw new Error('Invalid details')
    } catch { return fail(400, 'No se pudo leer el formulario.') }
    documents.validate(details)
    const file = form.get('attachment')
    let bytes
    if (file !== null) {
      if (typeof file === 'string' || file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf') || file.size < 1 || file.size > MAX_DOCUMENT_BYTES) return fail(400, 'Adjunta un PDF válido de hasta 3 MB.')
      bytes = Buffer.from(await file.arrayBuffer())
    }
    return res.status(201).json(await documents.submit(details, bytes, user))
  } catch (error) {
    if (error.isApplicationFailure) return fail(failureStatus(error), error.message)
    console.error('Document operation failed', error?.code ?? 'unknown')
    return fail(500, 'No se pudo completar la operación. Inténtalo de nuevo.')
  }
} }
