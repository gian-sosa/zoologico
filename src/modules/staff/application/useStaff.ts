import { useCallback, useEffect, useState } from 'react'
import { staffRequest } from '../infrastructure/staff.client'

export type LowerRole = 'administrador_zoologico' | 'colaborador'
type Member = { user_id: string; email: string; role: LowerRole; created_at: string }
type Invitation = { email: string; role: LowerRole; expires_at: string; created_at: string }

export function useStaff() {
  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const result = await staffRequest('GET')
      setMembers(result.members ?? [])
      setInvitations(result.invitations ?? [])
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo consultar el personal.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { void reload() }, [reload])

  async function change(method: 'POST' | 'DELETE', email: string, role?: LowerRole) {
    if (busy) return false
    setBusy(true); setError(''); setNotice('')
    try {
      await staffRequest(method, email.trim().toLowerCase(), role)
      setNotice(method === 'POST'
        ? 'Invitación registrada. La cuenta tendrá que iniciar sesión con Google en los próximos 14 días.'
        : 'Acceso o invitación revocada.')
      await reload()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : method === 'POST' ? 'No fue posible invitar al usuario.' : 'No se pudo revocar el acceso.')
      return false
    } finally { setBusy(false) }
  }

  return { members, invitations, busy, loading, error, notice, reload, change }
}
