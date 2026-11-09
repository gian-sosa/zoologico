import { getSupabase } from '../../shared/supabase'
import type { DocumentDetails, DocumentType } from './documents'
import { validateDocument } from './documents'
import { runBatch } from '../../shared/batch'

export interface DocumentRequest {
  id: string
  name: string
  institution: string
  email: string
  phone: string
  document_type: DocumentType
  document_number: string
  subject: string
  message: string
  attachment_path: string | null
  createdAt: string
  /** Campos heredados: se conservan en los registros educativos anteriores. */
  visitDate?: string | null
  students?: number | null
}

function client() {
  const db = getSupabase()
  if (!db) throw new Error('Mesa de Partes aún no está configurada.')
  return db
}

async function sessionToken() {
  const db = client()
  const { data, error } = await db.auth.getSession()
  if (error) throw error
  if (data.session) return data.session.access_token
  const { data: signedIn, error: signInError } = await db.auth.signInAnonymously()
  if (signInError || !signedIn.session) throw new Error('No se pudo iniciar la sesión para enviar el documento.')
  return signedIn.session.access_token
}

export const REQUESTS_PAGE_SIZE = 50

export async function listRequests(page = 0): Promise<{ requests: DocumentRequest[]; total: number; hasMore: boolean }> {
  // Se conserva el nombre de tabla histórico para no perder las solicitudes existentes.
  const offset = Math.max(0, Math.floor(page)) * REQUESTS_PAGE_SIZE
  const { data, count, error } = await client().from('discount_requests').select('*', { count: 'exact' })
    .eq('submission_status', 'received').order('createdAt', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + REQUESTS_PAGE_SIZE - 1)
  if (error) throw error
  return { requests: data ?? [], total: count ?? 0, hasMore: offset + (data?.length ?? 0) < (count ?? 0) }
}

export async function saveRequest(details: DocumentDetails, attachment: File | null): Promise<{ id: string }> {
  if (Object.keys(validateDocument(details, attachment)).length) throw new Error('Revisa los datos del formulario.')
  const body = new FormData()
  body.set('details', JSON.stringify(details))
  if (attachment) body.set('attachment', attachment)
  const token = await sessionToken()
  let response: Response
  try {
    response = await fetch('/api/documents', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body, signal: AbortSignal.timeout(60000) })
  } catch {
    throw new Error('Se interrumpió la conexión y no se pudo confirmar la recepción. Conserva tus datos y consulta con Mesa de Partes antes de repetir el envío.')
  }
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.id) throw new Error(result?.error ?? 'No se pudo enviar el documento. Inténtalo de nuevo.')
  return { id: result.id }
}

export async function attachmentUrl(path: string): Promise<string> {
  const { data, error } = await client().storage.from('request-documents').createSignedUrl(path, 60, { download: 'documento.pdf' })
  if (error) throw error
  return data.signedUrl
}

export async function deleteRequest(id: string): Promise<void> {
  const response = await fetch(`/api/documents?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${await sessionToken()}` }, signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error('No se pudo eliminar el documento y sus adjuntos.')
}

export async function clearRequests(ids: readonly string[]) {
  return runBatch(ids, deleteRequest)
}
