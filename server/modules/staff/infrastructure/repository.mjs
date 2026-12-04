import { failure } from '../../../core/errors/failure.mjs'

async function result(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}

export function staffRepository(db) {
  return {
    member: id => result(db.from('photo_admins').select('user_id,role,email').eq('user_id', id).maybeSingle()),
    invitation: email => result(db.from('staff_invitations').select('role,expires_at').eq('email', email).maybeSingle()),
    async list() {
      const [members, invitations] = await Promise.all([
        result(db.from('photo_admins').select('user_id,email,role,created_at').order('created_at', { ascending: false }).limit(200)),
        result(db.from('staff_invitations').select('email,role,created_at,expires_at').order('created_at', { ascending: false }).limit(200)),
      ])
      return { members, invitations }
    },
    async activate(userId, email, role) {
      try {
        return await result(db.from('photo_admins').insert({ user_id: userId, email, role }).select('role').single())
      } catch (error) {
        if (error.code === '23505') throw failure('conflict', 'Esta cuenta ya está registrada.')
        throw error
      }
    },
    async change(actorId, operation, email, role) {
      // La base de datos conserva la validación jerárquica, transacción y auditoría.
      const { error } = await db.rpc('manage_staff', {
        p_actor_id: actorId, p_operation: operation, p_email: email, p_role: role,
      })
      if (!error) return
      if (error.code === '42501' && ![
        'Permiso de personal insuficiente',
        'No puedes asignar roles de tu nivel o superior',
        'No puedes revocar cuentas de tu nivel o superior',
      ].includes(error.message)) {
        throw failure('internal', 'La gestión de personal no está disponible por un problema de permisos del servidor. Contacta al responsable del sistema.')
      }
      const failures = {
        '42501': ['forbidden', 'No puedes modificar una cuenta de tu nivel o superior.'],
        '23505': ['conflict', 'La cuenta ya está autorizada o tiene una invitación.'],
        P0002: ['missing', 'No se encontró la cuenta.'],
        '22023': ['invalid', 'Datos inválidos.'],
      }
      if (failures[error.code]) throw failure(...failures[error.code])
      throw error
    },
  }
}
