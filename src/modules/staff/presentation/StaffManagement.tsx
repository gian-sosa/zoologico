import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getSupabase } from '../../../shared/supabase'
import type { Role } from '../../../features/auth/roles'

type LowerRole = 'administrador_zoologico' | 'colaborador'
type Member = { user_id: string; email: string; role: LowerRole; created_at: string }
type Invitation = { email: string; role: LowerRole; expires_at: string; created_at: string }
type ListResponse = { members: Member[]; invitations: Invitation[] }
const nameFor = (role: LowerRole) => role === 'administrador_zoologico' ? 'Administrador del Zoológico' : 'Colaborador'

export default function StaffManagement({role}: {role: Role}) {
  const [email, setEmail] = useState('')
  const [newRole, setNewRole] = useState<LowerRole>('colaborador')
  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const request = useCallback(async (method: 'GET' | 'POST' | 'DELETE', url: string, body?: object) => {
    const supabase = getSupabase()
    if (!supabase) throw new Error('Supabase no está configurado.')
    const { data, error: authError } = await supabase.auth.getSession()
    if (authError || !data.session?.access_token) throw new Error('La sesión ha expirado. Inicia sesión de nuevo.')
    const response = await fetch(url, {
      method, cache: 'no-store',
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error ?? 'No se pudo completar la operación.')
    return result
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const result = await request('GET', '/api/staff') as ListResponse
      setMembers(result.members ?? [])
      setInvitations(result.invitations ?? [])
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo consultar el personal.')
    } finally { setLoading(false) }
  }, [request])

  useEffect(() => { void reload() }, [reload])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      await request('POST', '/api/staff', { email:email.trim().toLowerCase(), role:newRole })
      setEmail('')
      setNotice('Invitación registrada. La cuenta tendrá que iniciar sesión con Google en los próximos 14 días.')
      await reload()
    } catch (e) { setError(e instanceof Error ? e.message : 'No fue posible invitar al usuario.') }
    finally { setBusy(false) }
  }
  const remove = async (targetEmail: string) => {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      await request('DELETE', `/api/staff?email=${encodeURIComponent(targetEmail)}`)
      setConfirmEmail(null)
      setNotice('Acceso o invitación revocada.')
      await reload()
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo revocar el acceso.') }
    finally { setBusy(false) }
  }
  const options: LowerRole[] = role === 'administrador_general'
    ? ['administrador_zoologico','colaborador'] : ['colaborador']
  return (
    <section aria-label="Gestión de personal" className="mt-6 space-y-6">
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h2 className="font-heading text-xl font-semibold text-foreground">Invitar personal</h2>
        <p className="mt-2 text-sm text-muted-foreground">Solo puedes agregar y revocar personas de un nivel inferior al tuyo. Todas deben utilizar una cuenta Google institucional @unsch.edu.pe.</p>
        <form onSubmit={submit} className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-1 text-sm font-medium text-foreground">Correo institucional
            <input required type="email" autoComplete="email" placeholder="trabajador@unsch.edu.pe" value={email} onChange={event=>setEmail(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3 text-foreground" />
          </label>
          <label className="space-y-1 text-sm font-medium text-foreground">Rol
            <select value={options.includes(newRole) ? newRole : options[0]} onChange={event=>setNewRole(event.target.value as LowerRole)} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3 text-foreground">
              {options.map(option=><option value={option} key={option}>{nameFor(option)}</option>)}
            </select>
          </label>
          <button disabled={busy || loading} type="submit" className="min-h-11 rounded-full bg-primary px-6 font-semibold text-on-primary disabled:opacity-50">Agregar</button>
        </form>
        {notice && <p role="status" className="mt-4 text-sm text-foreground">{notice}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </div>
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-semibold text-foreground">Cuentas bajo tu responsabilidad</h2>
          <button disabled={loading || busy} type="button" onClick={()=>void reload()} className="rounded-full border border-border px-4 py-2 text-sm text-foreground">Actualizar</button>
        </div>
        {loading ? <p role="status" className="mt-4 text-sm text-muted-foreground">Cargando usuarios…</p> : members.length+invitations.length===0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Todavía no hay cuentas de niveles inferiores registradas.</p>
        ) : <ul className="mt-5 divide-y divide-border">
          {[...members.map(m=>({...m,status:'Activo'})),...invitations.map(m=>({...m,status:'Invitación pendiente'}))].map(item=>(
            <li key={item.email} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="wrap-break-words text-sm font-semibold text-foreground">{item.email}</p>
                <p className="text-xs text-muted-foreground">{nameFor(item.role)} · {item.status}</p>
              </div>
              {confirmEmail===item.email ? <div className="flex gap-2">
                <button disabled={busy} type="button" onClick={()=>void remove(item.email)} className="rounded-full bg-red-700 px-3 py-2 text-sm font-semibold text-white">Confirmar revocación</button>
                <button type="button" onClick={()=>setConfirmEmail(null)} className="rounded-full border border-border px-3 py-2 text-sm">Cancelar</button>
              </div> : <button disabled={busy} type="button" onClick={()=>setConfirmEmail(item.email)} className="rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-700">Revocar acceso</button>}
            </li>
          ))}
        </ul>}
      </div>
    </section>
  )
}
