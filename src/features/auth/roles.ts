export type StaffRole = 'administrador_general' | 'administrador_zoologico' | 'colaborador'
export type Role = StaffRole | 'visitante'
export const isStaff = (role: Role): role is StaffRole => role !== 'visitante'
export const isManager = (role: Role): boolean => role === 'administrador_general' || role === 'administrador_zoologico'
export const roleLabel = (role: Role): string => ({
  administrador_general: 'Administrador General',
  administrador_zoologico: 'Administrador del Zoológico',
  colaborador: 'Colaborador',
  visitante: 'Visitante',
}[role])
