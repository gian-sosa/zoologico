export interface TeamMember {
  id: string
  nombre: string
  biografia: string
  ocupacion: string
  foto_path: string
}

export type TeamDraft = Omit<TeamMember, 'id'>
