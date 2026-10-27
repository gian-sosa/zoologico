interface SessionClient {
  auth: {
    signOut(options: { scope: 'local' }): Promise<{ error: unknown }>
  }
}

/** Cierra la sesión actual sin revocar las sesiones de otros dispositivos. */
export async function signOutCurrentSession(client: SessionClient | null): Promise<void> {
  if (!client) return
  const { error } = await client.auth.signOut({ scope: 'local' })
  // El SDK puede devolver un error sin rechazar la promesa.
  if (error) throw error
}
