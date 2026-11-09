import { failure } from '../errors/failure.mjs'

export async function readBody(req, max = 100000, message = 'La solicitud supera el tamaño permitido.') {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > max) throw failure('too_large', message)
    chunks.push(bytes)
  }
  return Buffer.concat(chunks)
}
