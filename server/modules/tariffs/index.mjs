import { createTariffs } from './application/tariffs.mjs'
import { tariffsRepository } from './infrastructure/repository.mjs'
import { tariffsController } from './presentation/controller.mjs'

export function tariffsModule({ client, identity }) {
  return { handler: tariffsController(authorization => {
    const db = client()
    if (!db) return null
    const auth = identity(db)
    // Nunca escribir tarifas con privilegios service_role: RLS decide de nuevo.
    const scoped = client(authorization)
    return { identity: auth, tariffs: createTariffs({ repository: tariffsRepository(scoped), membership: id => auth.membership(id) }) }
  }) }
}
