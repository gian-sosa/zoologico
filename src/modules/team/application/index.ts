import { useCallback, useEffect, useState } from 'react'
import { listTeam } from '../infrastructure/team.store'
import type { TeamMember } from '../domain'

export { saveTeamMember, deleteTeamMember, teamPhotoUrl, uploadTeamPhoto, removeTeamPhoto } from '../infrastructure/team.store'

export function useTeam() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => {
    setLoading(true)
    setError('')
    setRevision(value => value + 1)
  }, [])
  useEffect(() => {
    let active = true
    listTeam().then(data => { if (active) setMembers(data) })
      .catch(() => { if (active) setError('No se pudo cargar el equipo. Comprueba tu conexión y vuelve a intentarlo.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])
  return { members, loading, error, refresh }
}
