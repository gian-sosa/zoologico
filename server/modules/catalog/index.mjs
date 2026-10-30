import { randomUUID } from 'node:crypto'
import { createCatalog } from './application/catalog.mjs'
import { catalogRepository } from './infrastructure/repository.mjs'
import { catalogController } from './presentation/catalog.mjs'
import { mediaController } from './presentation/media.mjs'

export function catalogModule({ client, identity, images }) {
  const resolve = () => {
    const db = client()
    return db && { catalog: createCatalog({ repository: catalogRepository(db), images, newId: randomUUID }), identity: identity(db) }
  }
  return { catalog: catalogController(resolve), media: mediaController(resolve) }
}
