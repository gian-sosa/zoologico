export const MAX_PHOTO_BYTES = 300 * 1024
export function validAuthor(author) {
  return author.length <= 40 && ![...author].some(char => char.codePointAt(0) < 32 || char.codePointAt(0) === 127)
}

export function photoDecision(photo, user, member, action, now) {
  const deny = (kind, message) => ({ error: { kind, message } })
  if (action === 'request-delete') {
    if (photo.owner_id !== user.id) return deny('forbidden', 'Solo el propietario puede solicitar la eliminación.')
    if (!['pending', 'published', 'rejected'].includes(photo.status)) return deny('conflict', 'La foto aún no está disponible para esta acción.')
    return { updates: { deletion_requested: true, deletion_requested_at: now, last_actor_id: user.id }, request: true }
  }
  if (!member || user.is_anonymous) return deny('forbidden', 'Esta decisión requiere un administrador autorizado.')
  const updates = {
    approve: { status: 'published', reviewed_by: user.id, reviewed_at: now },
    reject: { status: 'rejected', reviewed_by: user.id, reviewed_at: now },
    'reject-delete': { deletion_requested: false, deletion_requested_at: null },
    'approve-delete': { status: 'deleting' },
  }
  if (!Object.hasOwn(updates, action)) return deny('invalid', 'Acción inválida.')
  if (['approve', 'reject'].includes(action) && photo.status !== 'pending') return deny('conflict', 'Esta foto ya fue revisada.')
  if (action === 'reject-delete' && (!photo.deletion_requested || photo.status === 'deleting')) return deny('conflict', 'No hay solicitud de eliminación que pueda rechazarse.')
  if (action === 'approve-delete' && photo.status === 'uploading') return deny('conflict', 'La subida sigue en curso.')
  return { updates: { ...updates[action], last_actor_id: user.id }, remove: action === 'approve-delete' }
}
