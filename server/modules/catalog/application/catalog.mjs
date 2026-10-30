import { catalogChange } from '../domain/change.mjs'
import { mediaFormats, validAudio } from '../domain/media.mjs'
import { failure } from '../../../core/errors/failure.mjs'

/** Ports: repository.read(admin), change(change, actor), upload(path, data, type);
 * images.sanitize(data), newId(). Sin SDK ni objetos HTTP en los casos de uso. */
export function createCatalog({ repository, images, newId }) {
  return {
    read: (actor) => repository.read(!!actor),
    async change(body, actor) {
      let change
      try { change = catalogChange(body) } catch (error) { throw failure('invalid', error.message) }
      await repository.change(change, actor)
      return repository.read(!!actor)
    },
    async upload(data, type) {
      if (!Object.hasOwn(mediaFormats, type)) throw failure('unsupported', 'Usa WebP, MP3, OGG o WAV.')
      if (type === 'image/webp') {
        try { data = (await images.sanitize(data)).data } catch { throw failure('invalid', 'Imagen inválida.') }
      } else if (!validAudio(data, type)) throw failure('invalid', 'El archivo no corresponde al formato de audio declarado.')
      return repository.upload(`${newId()}.${mediaFormats[type]}`, data, type)
    },
  }
}
