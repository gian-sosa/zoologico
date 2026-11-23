export function createRouter(handlers) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    // Identificador público de revisión, no una credencial. Permite comprobar
    // que el smoke test observa el deployment esperado y no otro anterior.
    const sha = process.env.VERCEL_GIT_COMMIT_SHA
    if (/^[a-f0-9]{40}$/i.test(sha ?? '')) res.setHeader('X-Release-Sha', sha)
    const url = new URL(req.url ?? '/', 'http://local.invalid')
    // Vercel puede entregar la URL original o la reescrita. Solo la entrada
    // interna interpreta el selector insertado por los rewrites estáticos.
    const path = url.pathname === '/api/index' ? `/api/${url.searchParams.get('__route') ?? ''}` : url.pathname
    const handler = handlers.get(path)
    if (!handler) return res.status(404).json({ error: 'Endpoint de API no encontrado.' })
    return handler(req, res)
  }
}
