import { randomUUID } from 'node:crypto'
import { createDocuments } from './application/documents.mjs'
import { documentsRepository } from './infrastructure/repository.mjs'
import { documentsController } from './presentation/controller.mjs'

export function documentsModule({ client, identity }) {
  return { handler: documentsController(() => {
    const db = client()
    if (!db) return null
    const auth = identity(db)
    return { documents: createDocuments({ repository: documentsRepository(db), membership: id => auth.membership(id), newId: randomUUID, now: () => new Date().toISOString() }), identity: auth }
  }) }
}
