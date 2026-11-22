import { serverClient } from '../core/database/client.mjs'
import { createIdentity } from '../core/auth/identity.mjs'
import { catalogModule } from '../modules/catalog/index.mjs'
import { sanitizeWebp } from '../core/media/image.mjs'
import { documentsModule } from '../modules/documents/index.mjs'
import { claimsModule } from '../modules/claims/index.mjs'
import { tariffsModule } from '../modules/tariffs/index.mjs'
import { createRouter } from './router.mjs'

export function createBackend({ client = serverClient, identity = createIdentity } = {}) {
  const dependencies = { client, identity }
  const catalog = catalogModule({ ...dependencies, images: { sanitize: sanitizeWebp } })
  const documents = documentsModule(dependencies)
  const claims = claimsModule(dependencies)
  const tariffs = tariffsModule(dependencies)
  const routes = new Map([
    ['/api/fauna', catalog.catalog], ['/api/fauna-media', catalog.media],
    ['/api/documents', documents.handler],
    ['/api/claims', claims.handler], ['/api/tariffs', tariffs.handler],
  ])
  return { handle: createRouter(routes), routes, retryClaimEmails: claims.retry }
}

export const backend = createBackend()
