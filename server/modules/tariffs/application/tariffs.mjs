import { tariffChange } from '../domain/tariff.mjs'
import { failure } from '../../../core/errors/failure.mjs'

/** Ports: repository.{save,saveMany,reset}, membership(userId). La persistencia usa el JWT del actor. */
export function createTariffs({ repository, membership }) {
  return {
    async change(input, user) {
      if (!await membership(user.id)) throw failure('forbidden', 'Solo el personal autorizado puede modificar tarifas.')
      let change
      try { change = tariffChange(input) } catch (error) { throw failure('invalid', error.message) }
      if (change.action === 'save') await repository.save(change.id, change.price)
      else if (change.action === 'save-many') await repository.saveMany(change.tariffs)
      else await repository.reset(change.ids)
      return { ok: true }
    },
  }
}
