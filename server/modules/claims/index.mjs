import { createHash } from 'node:crypto'
import { createClaims } from './application/claims.mjs'
import { claimsRepository } from './infrastructure/repository.mjs'
import { sendClaimReceipt } from './infrastructure/mail.mjs'
import { claimsSettings } from './infrastructure/settings.mjs'
import { claimsController } from './presentation/controller.mjs'

export function claimsModule({ client }) {
  const resolve = () => {
    const db = client()
    return createClaims({ repository: claimsRepository(db), hash: value => createHash('sha256').update(value).digest('hex'), receipt: { send: claim => sendClaimReceipt(db, claim) } })
  }
  return { handler: claimsController({ settings: claimsSettings, resolve }), retry: () => resolve().retryReceipts() }
}
