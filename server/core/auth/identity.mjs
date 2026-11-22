import { failure } from '../errors/failure.mjs'

export function createIdentity(db) {
  return {
    async user(authorization, missing = 'Necesitas iniciar sesión.', expired = 'La sesión expiró.') {
      const token = authorization?.match(/^Bearer (.+)$/)?.[1]
      if (!token) throw failure('unauthenticated', missing)
      const { data: { user }, error } = await db.auth.getUser(token)
      if (error || !user) throw failure('unauthenticated', expired)
      return user
    },
    async membership(userId) {
      const { data, error } = await db.from('photo_admins').select('user_id,role').eq('user_id', userId).in('role', ['administrador_general', 'administrador_zoologico']).maybeSingle()
      if (error) throw error
      return data
    },
    async catalogAdmin(authorization) {
      const user = await this.user(authorization)
      const domain = (process.env.VITE_ADMIN_EMAIL_DOMAIN ?? 'unsch.edu.pe').trim().toLowerCase()
      const denied = () => failure('forbidden', 'Acción exclusiva para administradores autorizados.')
      if (user.is_anonymous || !user.email?.toLowerCase().endsWith(`@${domain}`)) throw denied()
      // Catálogo históricamente convierte también el fallo de membresía en 403.
      try { if (!await this.membership(user.id)) throw denied() } catch { throw denied() }
      return user.id
    },
  }
}
