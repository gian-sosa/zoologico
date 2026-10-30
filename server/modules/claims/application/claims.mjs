import { validateClaim, claimEmail, validSubmissionKey } from '../domain/claim.mjs'
import { failure } from '../../../core/errors/failure.mjs'

/** Ports: repository.{insert,findSubmission,pending}, hash(value), receipt.send(claim). */
export function createClaims({ repository, hash, receipt }) {
  return {
    async submit(input, provider) {
      if (!input || !validSubmissionKey(input.submission_key)) throw failure('invalid', 'Identificador de envío inválido.')
      const { value, errors } = validateClaim(input.details)
      if (Object.keys(errors).length) throw failure('invalid', 'Revisa los campos de la hoja.', { errors })
      const payloadHash = hash(JSON.stringify(value))
      let claim
      try {
        claim = await repository.insert({ submission_key: input.submission_key, payload_hash: payloadHash, details: value, provider,
          receipt_email_status: claimEmail(value) ? 'pending' : 'not_requested' })
      } catch (error) {
        if (error.code !== '23505') throw error
        claim = await repository.findSubmission(input.submission_key)
        if (claim.payload_hash !== payloadHash) throw failure('conflict', 'El envío anterior tiene otros datos. Conserva esta página y contacta al establecimiento para verificar su registro antes de intentar otra presentación.')
      }
      const emailStatus = await receipt.send(claim)
      return { code: claim.code, created_at: claim.created_at, provider: claim.provider, details: claim.details,
        receipt_email_status: emailStatus, provider_actions: claim.provider_actions }
    },
    async retryReceipts() {
      const claims = await repository.pending()
      let pending = 0
      for (const claim of claims) if (await receipt.send(claim) !== 'sent') pending++
      return { count: claims.length, pending }
    },
  }
}
