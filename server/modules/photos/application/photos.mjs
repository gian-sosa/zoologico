import { validAuthor, photoDecision } from '../domain/photo.mjs'
import { failure } from '../../../core/errors/failure.mjs'

/** Ports: repository.{find,reserve,upload,confirm,change,removeObject,remove};
 * membership(userId), images.sanitize(bytes), newId(), now(). */
export function createPhotos({ repository, membership, images, newId, now }) {
  return {
    async moderate(id, action, user) {
      const photo = await repository.find(id)
      if (!photo) throw failure('missing', 'La foto ya no existe.')
      const member = await membership(user.id)
      const decision = photoDecision(photo, user, member, action, now())
      if (decision.error) throw failure(decision.error.kind, decision.error.message)
      const changed = await repository.change(photo, decision.updates, !decision.request)
      if (!changed.length) throw failure('conflict', decision.request ? 'El estado cambió. Actualiza el muro.' : 'El estado cambió. Actualiza el panel.')
      if (decision.remove) {
        await repository.removeObject(photo.object_path)
        await repository.remove(id)
      }
      return decision.request ? { id } : { id, action }
    },
    async upload(input, author, user) {
      if (!input.length) throw failure('invalid', 'La imagen está vacía.')
      let output
      try { output = await images.sanitize(input) } catch { throw failure('invalid', 'La imagen es inválida o supera los límites permitidos.') }
      if (!validAuthor(author)) throw failure('invalid', 'Nombre inválido (máximo 40 caracteres).')
      const id = newId()
      const path = `${user.id}/${id}.webp`
      try {
        await repository.reserve({ id, owner_id: user.id, last_actor_id: user.id, author: author || 'Visitante anónimo', object_path: path,
          width: output.info.width, height: output.info.height, byte_size: output.data.length, status: 'uploading' })
      } catch (error) {
        if (error.code === 'P0001') throw failure('quota', 'Alcanzaste el límite diario de fotos. Inténtalo mañana.')
        throw error
      }
      // Mantener uploading si Storage falla: un timeout puede haber escrito el objeto.
      await repository.upload(path, output.data)
      if (!await repository.confirm(id)) throw failure('conflict', 'La subida no pudo confirmarse para revisión. Contacta con el administrador antes de reenviarla.')
      return { id }
    },
    async cleanup(cutoff) {
      const photos = await repository.incomplete(cutoff)
      for (const photo of photos) {
        if (!(await repository.change(photo, { status: 'deleting', last_actor_id: null }, false)).length) continue
        await repository.removeObject(photo.object_path)
        await repository.remove(photo.id)
      }
      return photos.length
    },
  }
}
