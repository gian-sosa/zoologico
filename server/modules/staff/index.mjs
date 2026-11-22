import { readBody } from '../../core/http/body.mjs'
import { GENERAL, ADMIN, canAssign, canRevoke, isManager, validEmail } from './hierarchy.mjs'

const reject = (res, code, message) => res.status(code).json({ error: message })
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
const failure = (error, res) => {
  if (error?.isApplicationFailure) return reject(res, 401, 'Se requiere una sesión válida.')
  console.error('Staff management failed', error?.code ?? 'unknown')
  return reject(res, 500, 'No se pudo completar la gestión del personal.')
}
const parse = async req => {
  if (!req.headers['content-type']?.startsWith('application/json')) return null
  try {
    const raw = await readBody(req, 2048)
    const data = JSON.parse(raw.toString('utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch { return null }
}

// Los controles jerárquicos se ejecutan en el servidor en cada petición.
// No se expone nunca SUPABASE_SERVICE_ROLE_KEY al navegador.
export function staffModule({ client, identity }) {
  const activate = async (req, res) => {
    if (req.method !== 'POST') { res.setHeader('Allow','POST'); return reject(res,405,'Método no permitido.') }
    const db = client()
    if (!db) return reject(res,503,'El servicio de personal no está configurado.')
    try {
      const user = await identity(db).user(req.headers.authorization)
      const email = normalize(user.email)
      const google = user.app_metadata?.provider === 'google'
        || (Array.isArray(user.app_metadata?.providers) && user.app_metadata.providers.includes('google'))
      if (user.is_anonymous || !google || !user.email_confirmed_at || !validEmail(email)) {
        return reject(res,403,'Solo se admiten cuentas Google institucionales verificadas.')
      }
      const current = await db.from('photo_admins').select('role').eq('user_id',user.id).maybeSingle()
      if (current.error) throw current.error
      if (current.data) return res.status(200).json({role:current.data.role})
      const pending = await db.from('staff_invitations').select('role,expires_at').eq('email',email).maybeSingle()
      if (pending.error) throw pending.error
      if (!pending.data || Date.parse(pending.data.expires_at) <= Date.now()) {
        return reject(res,403,'Esta cuenta aún no tiene una invitación vigente.')
      }
      // El trigger valida la identidad en auth.users y consume la invitación
      // en la misma transacción que crea la membresía.
      const created = await db.from('photo_admins').insert({
        user_id:user.id, email, role:pending.data.role
      }).select('role').single()
      if (created.error) {
        if (created.error.code === '23505') return reject(res,409,'Esta cuenta ya está registrada.')
        throw created.error
      }
      return res.status(200).json({role:created.data.role})
    } catch (error) { return failure(error,res) }
  }

  const manage = async (req, res) => {
    if (!['GET','POST','DELETE'].includes(req.method)) {
      res.setHeader('Allow','GET, POST, DELETE')
      return reject(res,405,'Método no permitido.')
    }
    const db = client()
    if (!db) return reject(res,503,'El servicio de personal no está configurado.')
    try {
      const user = await identity(db).user(req.headers.authorization)
      const actorLookup = await db.from('photo_admins').select('user_id,role,email')
        .eq('user_id',user.id).maybeSingle()
      if (actorLookup.error) throw actorLookup.error
      const actor = actorLookup.data
      if (!actor || !isManager(actor.role) || user.is_anonymous || normalize(user.email) !== actor.email) {
        return reject(res,403,'No tienes permiso para gestionar personal.')
      }
      if (req.method === 'GET') {
        const [members,pending] = await Promise.all([
          db.from('photo_admins').select('user_id,email,role,created_at').order('created_at',{ascending:false}).limit(200),
          db.from('staff_invitations').select('email,role,created_at,expires_at').order('created_at',{ascending:false}).limit(200),
        ])
        if (members.error) throw members.error
        if (pending.error) throw pending.error
        return res.status(200).json({
          role:actor.role,
          members:members.data.filter(row=>canRevoke(actor.role,row.role)),
          invitations:pending.data.filter(row=>canRevoke(actor.role,row.role)),
        })
      }
      let email, targetRole, operation
      if (req.method === 'POST') {
        const body = await parse(req)
        if (!body) return reject(res,400,'Se requiere un JSON válido.')
        email = normalize(body.email)
        targetRole = body.role
        if (!validEmail(email) || !canAssign(actor.role,targetRole)) {
          return reject(res,403,'Solo puedes invitar cuentas institucionales de niveles inferiores.')
        }
        const [member,pending] = await Promise.all([
          db.from('photo_admins').select('role').eq('email',email).maybeSingle(),
          db.from('staff_invitations').select('role').eq('email',email).maybeSingle(),
        ])
        if (member.error) throw member.error
        if (pending.error) throw pending.error
        if (member.data || pending.data) return reject(res,409,'Esta cuenta ya está autorizada o tiene una invitación pendiente.')
        const inserted = await db.from('staff_invitations').insert({
          email,role:targetRole,invited_by:actor.user_id
        })
        if (inserted.error) {
          if (inserted.error.code === '23505') return reject(res,409,'Ya existe una invitación para esta cuenta.')
          throw inserted.error
        }
        operation='invite'
      } else {
        email = normalize(new URL(req.url,'https://local.invalid').searchParams.get('email'))
        if (!validEmail(email) || email === actor.email) return reject(res,400,'Cuenta no válida.')
        const [member,pending] = await Promise.all([
          db.from('photo_admins').select('user_id,role').eq('email',email).maybeSingle(),
          db.from('staff_invitations').select('role').eq('email',email).maybeSingle(),
        ])
        if (member.error) throw member.error
        if (pending.error) throw pending.error
        const target = member.data ?? pending.data
        if (!target) return reject(res,404,'No se encontró la cuenta.')
        if (!canRevoke(actor.role,target.role)) return reject(res,403,'No puedes modificar a una cuenta de tu nivel o superior.')
        targetRole=target.role
        const removed = member.data
          ? await db.from('photo_admins').delete().eq('user_id',member.data.user_id).eq('role',targetRole).select('user_id')
          : await db.from('staff_invitations').delete().eq('email',email).eq('role',targetRole).select('email')
        if (removed.error) throw removed.error
        if (!removed.data?.length) return reject(res,409,'La cuenta cambió. Actualiza la lista.')
        operation=member.data?'revoke':'cancel_invite'
      }
      const audit = await db.from('staff_audit').insert({
        actor_id:actor.user_id,operation,target_email:email,target_role:targetRole
      })
      if (audit.error) console.error('Staff audit failed',audit.error.code??'unknown')
      return res.status(200).json({ok:true})
    } catch (error) { return failure(error,res) }
  }

  return { manage, activate }
}
