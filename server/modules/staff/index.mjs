import { createStaff } from './application/staff.mjs'
import { staffRepository } from './infrastructure/repository.mjs'
import { staffController } from './presentation/controller.mjs'

export function staffModule({ client, identity }) {
  return staffController(() => {
    const db = client()
    if (!db) return null
    return { staff: createStaff({ repository: staffRepository(db) }), identity: identity(db) }
  })
}
