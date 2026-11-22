export const GENERAL = 'administrador_general'
export const ADMIN = 'administrador_zoologico'
export const COLLABORATOR = 'colaborador'

export const rank = Object.freeze({ [GENERAL]: 1, [ADMIN]: 2, [COLLABORATOR]: 3 })
export const isManager = role => role === GENERAL || role === ADMIN
export const validStaffRole = role => Object.hasOwn(rank, role)
// No se puede asignar el propio nivel ni uno superior.
export const canAssign = (actor, next) => isManager(actor) && next !== GENERAL && validStaffRole(next) && rank[next] > rank[actor]
export const canRevoke = (actor, target) => isManager(actor) && validStaffRole(target) && rank[target] > rank[actor]
export const validEmail = email => typeof email === 'string'
  && /^[a-z0-9._%+\-]+@unsch\.edu\.pe$/.test(email)
