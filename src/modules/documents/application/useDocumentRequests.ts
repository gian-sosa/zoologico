import { useCallback, useEffect, useRef, useState } from 'react'
import { clearRequests, listRequests } from '../../../features/requests/requests.store'
import type { DocumentRequest } from '../../../features/requests/requests.store'

export function useDocumentRequests() {
  const [requests, setRequests] = useState<DocumentRequest[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const mutation = useRef(false)
  const version = useRef(0)
  const cancelReads = useCallback(() => { version.current++ }, [])

  const refresh = useCallback(async () => {
    const current = ++version.current
    setLoading(true)
    try {
      const result = await listRequests(page)
      if (current !== version.current) return
      setRequests(result.requests)
      setTotal(result.total)
      setHasMore(result.hasMore)
      setError('')
      if (!result.requests.length && page > 0) setPage(page - 1)
    } catch {
      if (current === version.current) setError('No se pudieron cargar las solicitudes. Intenta actualizar la bandeja.')
    } finally {
      if (current === version.current) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void Promise.resolve().then(refresh)
    return cancelReads
  }, [refresh, cancelReads])

  async function remove(ids: readonly string[]) {
    if (mutation.current) return null
    mutation.current = true
    setBusy(true)
    version.current++
    try { return await clearRequests([...ids]) }
    finally {
      await refresh()
      mutation.current = false
      setBusy(false)
    }
  }

  function changePage(next: number) {
    if (mutation.current || loading || next === page) return
    version.current++
    setRequests([])
    setLoading(true)
    setPage(Math.max(0, next))
  }

  return { requests, total, page, hasMore, loading, error, busy, refresh, changePage, remove }
}
