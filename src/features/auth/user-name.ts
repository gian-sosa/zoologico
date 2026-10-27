function namePart(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

/** Nombre del perfil para presentación; no se utiliza para autorizar el acceso. */
export function getUserFullName(user: { user_metadata?: Record<string, unknown> } | null | undefined): string {
  const metadata = user?.user_metadata
  const fullName = namePart(metadata?.full_name) || namePart(metadata?.name)
  if (fullName) return fullName

  const givenName = namePart(metadata?.given_name) || namePart(metadata?.first_name)
  const familyName = namePart(metadata?.family_name) || namePart(metadata?.last_name)
  return [givenName, familyName].filter(Boolean).join(' ') || 'Administrador'
}
