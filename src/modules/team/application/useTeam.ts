import { useCallback, useEffect, useState } from 'react'
import * as repository from '../infrastructure/team.store'
import { createTeam } from './team'
import type { TeamMember } from '../domain'

export const team = createTeam(repository)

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
    repository.listTeam().then(data => { if (active) setMembers(data) })
      .catch(() => { if (active) setError('No se pudo cargar el equipo. Comprueba tu conexión y vuelve a intentarlo.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])
  return { members, loading, error, refresh }
}
