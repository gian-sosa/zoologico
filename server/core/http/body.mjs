import { failure } from '../errors/failure.mjs'

export async function readBody(req, max = 100000, message = 'La solicitud supera el tamaño permitido.') {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > max) throw failure('too_large', message)
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}
