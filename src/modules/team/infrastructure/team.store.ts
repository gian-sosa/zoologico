import { getSupabase } from '../../../shared/supabase'
import { fileToCompressedWebP } from '../../../shared/image'
import type { TeamDraft, TeamMember } from '../domain'

const BUCKET = 'nosotros'
const COLUMNS = 'id,nombre,biografia,ocupacion,foto_path'

function client() {
  const db = getSupabase()
  if (!db) throw new Error('No se pudo conectar con el equipo del zoológico.')
  return db
}

export async function listTeam(): Promise<TeamMember[]> {
  const db = client()
  const members: TeamMember[] = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.from('nosotros').select(COLUMNS)
      .order('nombre').order('id').range(offset, offset + 99)
    if (error) throw new Error('No se pudo cargar el equipo. Inténtalo de nuevo.')
    members.push(...data)
    if (data.length < 100) return members
  }
}

export function teamPhotoUrl(path: string): string {
  return client().storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

export async function uploadTeamPhoto(file: File): Promise<string> {
  const image = await fileToCompressedWebP(file)
  const path = `${crypto.randomUUID()}.webp`
  const { error } = await client().storage.from(BUCKET).upload(path, image, { contentType: 'image/webp', upsert: false })
  if (error) throw new Error('No se pudo subir la foto. Comprueba tu sesión e inténtalo de nuevo.')
  return path
}

export async function removeTeamPhoto(path: string): Promise<boolean> {
  try {
    const { error } = await client().storage.from(BUCKET).remove([path])
    return !error
  } catch { return false }
}

export async function saveTeamMember(id: string, draft: TeamDraft, existing: boolean): Promise<TeamMember> {
  const record = { nombre: draft.nombre.trim(), biografia: draft.biografia.trim(), ocupacion: draft.ocupacion.trim(), foto_path: draft.foto_path }
  if (!record.nombre || !record.biografia || !record.ocupacion || !record.foto_path) {
    throw new Error('Completa el nombre, la ocupación, la biografía y la foto.')
  }
  const db = client()
  // Un id estable permite reintentar un alta sin duplicar el perfil si la respuesta se pierde.
  const query = existing ? db.from('nosotros').update(record).eq('id', id) : db.from('nosotros').upsert({ id, ...record })
  const { data, error } = await query.select(COLUMNS).single()
  if (error) throw new Error('No se pudo confirmar el guardado. Conservamos los datos; comprueba tu sesión y vuelve a guardar.')
  return data
}

export async function deleteTeamMember(id: string): Promise<void> {
  const { data, error } = await client().from('nosotros').delete().eq('id', id).select('id')
  if (error || !data?.length) throw new Error('No se pudo eliminar el perfil. Actualiza la lista y comprueba tu sesión.')
}
