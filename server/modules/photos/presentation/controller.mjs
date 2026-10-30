import { readBody } from '../../../core/http/body.mjs'
import { failureStatus } from '../../../core/http/failure-status.mjs'
import { MAX_PHOTO_BYTES } from '../domain/photo.mjs'

export function photosController(resolve) { return async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  const fail = (status, error) => res.status(status).json({ error })
  if (!['POST', 'PATCH'].includes(req.method)) {
    res.setHeader('Allow', 'POST, PATCH')
    return fail(405, 'Método no permitido.')
  }
  const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter(name => !process.env[name]?.trim())
  if (missing.length) return res.status(503).json({ error: 'El almacenamiento de fotos aún no está configurado.', code: 'PHOTO_STORAGE_NOT_CONFIGURED', missing })
  const { photos, identity } = resolve()
  try {
    const user = await identity.user(req.headers.authorization, 'Necesitas una sesión para esta acción.', 'La sesión expiró. Recarga la página.')
    const params = new URL(req.url, 'https://local.invalid').searchParams
    if (req.method === 'PATCH') {
      const id = params.get('id')
      if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return fail(400, 'Identificador inválido.')
      return res.status(200).json(await photos.moderate(id, params.get('action'), user))
    }
    if (req.headers['content-type'] !== 'image/webp') return fail(415, 'Solo se aceptan imágenes WebP.')
    const bytes = await readBody(req, MAX_PHOTO_BYTES, 'El archivo supera los 300 KB.')
    const author = (params.get('author') ?? '').trim()
    return res.status(201).json(await photos.upload(bytes, author, user))
  } catch (error) {
    if (error.isApplicationFailure) return fail(failureStatus(error), error.message)
    console.error('Photo operation failed', error?.code ?? 'unknown')
    return fail(500, 'No se pudo completar la operación. Inténtalo de nuevo.')
  }
} }
