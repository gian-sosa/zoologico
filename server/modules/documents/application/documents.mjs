import { documentValues, recognizablePdf } from '../domain/document.mjs'
import { failure } from '../../../core/errors/failure.mjs'

/** Ports: repository.{find,removeObject,remove,reserve,upload,receive},
 * membership(userId), newId(), now(). */
export function createDocuments({ repository, membership, newId, now }) {
  return {
    validate(details) {
      try { return documentValues(details) } catch (error) { throw failure('invalid', error.message) }
    },
    async remove(id, user) {
      if (!await membership(user.id)) throw failure('forbidden', 'Solo el personal autorizado puede eliminar documentos.')
      const document = await repository.find(id)
      if (!document) throw failure('missing', 'El documento ya no existe.')
      if (document.attachment_path) await repository.removeObject(document.attachment_path)
      await repository.remove(id)
      return { id }
    },
    async submit(details, bytes, user) {
      const values = this.validate(details)
      if (bytes && !recognizablePdf(bytes)) throw failure('invalid', 'El archivo no tiene un formato PDF reconocible.')
      const id = newId()
      const path = bytes ? `${user.id}/${id}.pdf` : null
      try {
        await repository.reserve({ ...values, id, owner_id: user.id, document_type: details.document_type,
          attachment_path: path, submission_status: bytes ? 'uploading' : 'received', consent_at: now() })
      } catch (error) {
        if (error.code === 'P0001') throw failure('quota', 'Alcanzaste el límite de envíos diarios. Inténtalo más tarde.')
        throw error
      }
      if (bytes) {
        await repository.upload(path, bytes)
        await repository.receive(id)
      }
      return { id }
    },
  }
}
