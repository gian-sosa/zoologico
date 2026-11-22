import { serverClient } from '../core/database/client.mjs'
import { createIdentity } from '../core/auth/identity.mjs'
import { catalogModule } from '../modules/catalog/index.mjs'
import { photosModule, photoImages } from '../modules/photos/index.mjs'
import { documentsModule } from '../modules/documents/index.mjs'
import { claimsModule } from '../modules/claims/index.mjs'
import { tariffsModule } from '../modules/tariffs/index.mjs'
import { staffModule } from '../modules/staff/index.mjs'
import { createRouter } from './router.mjs'

export function createBackend({ client = serverClient, identity = createIdentity } = {}) {
  const dependencies = { client, identity }
  const catalog = catalogModule({ ...dependencies, images: photoImages })
  const photos = photosModule(dependencies)
  const documents = documentsModule(dependencies)
  const claims = claimsModule(dependencies)
  const tariffs = tariffsModule(dependencies)
  const staff = staffModule(dependencies)
  const routes = new Map([
    ['/api/fauna', catalog.catalog], ['/api/fauna-media', catalog.media],
    ['/api/photos', photos.handler], ['/api/documents', documents.handler],
    ['/api/claims', claims.handler], ['/api/tariffs', tariffs.handler],
    ['/api/staff', staff.manage], ['/api/staff-access', staff.activate],
  ])
  return { handle: createRouter(routes), routes, cleanupPhotos: photos.cleanup, retryClaimEmails: claims.retry }
}

export const backend = createBackend()
