import { randomUUID } from 'node:crypto'
import { createPhotos } from './application/photos.mjs'
import { photosRepository } from './infrastructure/repository.mjs'
import { photosController } from './presentation/controller.mjs'
import { sanitizeWebp } from './infrastructure/image.mjs'

export const photoImages = { sanitize: sanitizeWebp }
export function photosModule({ client, identity }) {
  const resolve = () => {
    const db = client()
    if (!db) return null
    const auth = identity(db)
    return { photos: createPhotos({ repository: photosRepository(db), membership: id => auth.membership(id), images: photoImages, newId: randomUUID, now: () => new Date().toISOString() }), identity: auth }
  }
  return { handler: photosController(resolve), cleanup: cutoff => resolve().photos.cleanup(cutoff) }
}
