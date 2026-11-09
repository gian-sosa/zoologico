const POST_LOGIN_NEXT_KEY = 'totorilla-post-login-next'
const POST_LOGIN_NEXT_TTL_MS = 10 * 60 * 1000
const DEFAULT_DESTINATION = '/administracion/panel'

/** Acepta solo rutas locales, incluso cuando el destino proviene del almacenamiento. */
export function safePostLoginPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')
    || [...value].some(char => char === '\\' || char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return DEFAULT_DESTINATION
  try {
    const url = new URL(value, 'https://totorilla.invalid')
    if (url.origin !== 'https://totorilla.invalid') return DEFAULT_DESTINATION
    return `${url.pathname}${url.search}${url.hash}`
  } catch { return DEFAULT_DESTINATION }
}

export function savePostLoginNext(next: string): void {
  try { sessionStorage.setItem(POST_LOGIN_NEXT_KEY, JSON.stringify({ next: safePostLoginPath(next), at: Date.now() })) }
  catch { /* El redirectTo de OAuth conserva el destino sin almacenamiento. */ }
}

export function clearPostLoginNext(): void {
  try { sessionStorage.removeItem(POST_LOGIN_NEXT_KEY) }
  catch { /* El almacenamiento puede estar bloqueado. */ }
}

export function consumePostLoginNext(): string | null {
  try {
    const raw = sessionStorage.getItem(POST_LOGIN_NEXT_KEY)
    if (!raw) return null
    clearPostLoginNext()
    const parsed = JSON.parse(raw) as { next?: unknown; at?: unknown } | null
    if (!parsed || typeof parsed.at !== 'number' || !Number.isFinite(parsed.at)) return null
    const age = Date.now() - parsed.at
    if (age < 0 || age > POST_LOGIN_NEXT_TTL_MS) return null
    return safePostLoginPath(parsed.next)
  } catch { return null }
}
