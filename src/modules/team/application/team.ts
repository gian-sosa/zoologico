import type { TeamDraft, TeamMember } from '../domain'

type TeamRepository = {
  saveTeamMember(id: string, draft: TeamDraft, existing: boolean): Promise<TeamMember>
  deleteTeamMember(id: string): Promise<void>
  uploadTeamPhoto(file: File): Promise<string>
  removeTeamPhoto(path: string): Promise<boolean>
  teamPhotoUrl(path: string): string
}

export function createTeam(repository: TeamRepository) {
  return {
    photoUrl: repository.teamPhotoUrl,
    async save(
      id: string,
      original: TeamMember | null,
      draft: TeamDraft,
      file: File | null,
      onUploaded: (draft: TeamDraft) => void,
    ): Promise<boolean> {
      let next = { ...draft }
      if (file) {
        const path = await repository.uploadTeamPhoto(file)
        if (draft.foto_path && draft.foto_path !== original?.foto_path) {
          await repository.removeTeamPhoto(draft.foto_path)
        }
        next = { ...next, foto_path: path }
        // Conservar la subida aunque falle el guardado evita duplicarla al reintentar.
        onUploaded(next)
      }
      await repository.saveTeamMember(id, next, Boolean(original))
      const previous = original?.foto_path
      return !previous || previous === next.foto_path || repository.removeTeamPhoto(previous)
    },
    async discard(draft: TeamDraft, original: TeamMember | null) {
      if (draft.foto_path && draft.foto_path !== original?.foto_path) {
        // RLS protege fotos que un guardado incierto dejó referenciadas.
        await repository.removeTeamPhoto(draft.foto_path)
      }
    },
    async remove(member: TeamMember): Promise<boolean> {
      await repository.deleteTeamMember(member.id)
      return repository.removeTeamPhoto(member.foto_path)
    },
  }
}
