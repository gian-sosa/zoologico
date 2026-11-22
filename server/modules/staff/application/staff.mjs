import { canAssign, canRevoke, isManager, validEmail } from '../domain/hierarchy.mjs'
import { failure } from '../../../core/errors/failure.mjs'

const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : ''

export function createStaff({ repository, now = Date.now }) {
  async function manager(user) {
    const actor = await repository.member(user.id)
    if (!actor || !isManager(actor.role) || user.is_anonymous || normalize(user.email) !== actor.email) {
      throw failure('forbidden', 'No tienes permiso para gestionar personal.')
    }
    return actor
  }

  return {
    async activate(user) {
      const email = normalize(user.email)
      const google = user.app_metadata?.provider === 'google'
        || (Array.isArray(user.app_metadata?.providers) && user.app_metadata.providers.includes('google'))
      if (user.is_anonymous || !google || !user.email_confirmed_at || !validEmail(email)) {
        throw failure('forbidden', 'Solo se admiten cuentas Google institucionales verificadas.')
      }
      const current = await repository.member(user.id)
      if (current) return { role: current.role }
      const pending = await repository.invitation(email)
      if (!pending || Date.parse(pending.expires_at) <= now()) {
        throw failure('forbidden', 'Esta cuenta aún no tiene una invitación vigente.')
      }
      return repository.activate(user.id, email, pending.role)
    },
    async list(user) {
      const actor = await manager(user)
      const { members, invitations } = await repository.list()
      return {
        role: actor.role,
        members: members.filter(row => canRevoke(actor.role, row.role)),
        invitations: invitations.filter(row => canRevoke(actor.role, row.role)),
      }
    },
    async invite(user, input) {
      const actor = await manager(user)
      const email = normalize(input.email)
      if (!validEmail(email) || !canAssign(actor.role, input.role)) {
        throw failure('forbidden', 'Solo puedes invitar cuentas institucionales de niveles inferiores.')
      }
      await repository.change(actor.user_id, 'invite', email, input.role)
      return { ok: true }
    },
    async revoke(user, targetEmail) {
      const actor = await manager(user)
      const email = normalize(targetEmail)
      if (!validEmail(email) || email === actor.email) throw failure('invalid', 'Cuenta no válida.')
      await repository.change(actor.user_id, 'revoke', email, null)
      return { ok: true }
    },
  }
}
