import { useCallback, useEffect, useRef, useState } from 'react'
import { listPhotos, photoRequest } from '../../../features/community/photos.store'
import type { VisitorPhoto } from '../../../features/community/photos.store'
import { fileToCompressedWebP } from '../infrastructure/image'
import { runBatch } from '../../../shared/batch'

export type { VisitorPhoto }

export function useVisitorPhotos(moderation = false) {
  const [photos, setPhotos] = useState<VisitorPhoto[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState<number | null>(null)
  const [moderating, setModerating] = useState(false)
  const mutation = useRef(false)
  const busy = useRef(false)
  const readVersion = useRef(0)
  const refresh = useCallback(async () => {
    const version = ++readVersion.current
    setLoading(true)
    try {
      const result = await listPhotos(moderation, page)
      if (version !== readVersion.current) return
      setPhotos(result.photos)
      setHasMore(result.hasMore)
      setTotal(result.total)
      setLoadError('')
      if (!result.photos.length && page > 0) setPage(page - 1)
    } catch (cause) {
      if (version === readVersion.current) setLoadError(cause instanceof Error ? cause.message : 'No se pudieron cargar las fotos.')
    } finally {
      if (version === readVersion.current) setLoading(false)
    }
  }, [moderation, page])
  const cancelReads = useCallback(() => { readVersion.current++ }, [])
  const refreshManually = useCallback(async () => {
    // Una revisión explícita permite reintentar moderaciones; la renovación automática conserva sus errores.
    setError('')
    await refresh()
  }, [refresh])

  useEffect(() => {
    void Promise.resolve().then(refresh)
    // Renovar las URL firmadas antes de su vencimiento, incluso en pestañas abiertas.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !mutation.current && !busy.current) void refresh()
    }
    const interval = window.setInterval(onVisible, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelReads()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh, cancelReads])

  async function addFiles(files: File[], author: string) {
    if (busy.current || mutation.current || !files.length) return
    if (files.length > 6) {
      setError('Selecciona como máximo 6 fotos por vez.')
      return
    }
    busy.current = true
    setUploading(true)
    setError('')
    setNotice('')
    let added = 0
    let errorMessage = ''
    try {
      for (const file of files) {
        const blob = await fileToCompressedWebP(file)
        await photoRequest('POST', new URLSearchParams({ author }), blob)
        added++
      }
    } catch (cause) {
      errorMessage = cause instanceof Error ? cause.message : 'No se pudo subir la imagen.'
    } finally {
      // La lectura posterior no debe borrar un error parcial de subida.
      const uploadError = errorMessage
      await refresh()
      if (uploadError) setError(uploadError)
      if (added) setNotice(`${added} foto(s) enviada(s). Se publicarán después de la aprobación del administrador.`)
      busy.current = false
      setUploading(false)
    }
  }

  async function moderatePhotos(ids: readonly string[], action: string) {
    if (mutation.current || busy.current) return null
    mutation.current = true
    setModerating(true)
    cancelReads()
    setError('')
    setNotice('')
    try {
      const result = await runBatch([...ids], (id) => photoRequest('PATCH', new URLSearchParams({ id, action })))
      await refresh()
      if (result.failed.length) setError(`${result.failed.length} operación(es) no se pudieron completar. Actualiza el estado antes de reintentarlas.`)
      if (result.succeeded.length) setNotice(action === 'request-delete' ? 'Solicitud de eliminación enviada al administrador.' : `${result.succeeded.length} decisión(es) guardada(s).`)
      return result
    } finally {
      mutation.current = false
      setModerating(false)
    }
  }

  async function moderatePhoto(id: string, action: string) {
    const result = await moderatePhotos([id], action)
    return Boolean(result?.succeeded.length)
  }

  const removePhoto = (id: string) => moderatePhoto(id, 'request-delete')
  function changePage(next: number) {
    const target = Math.max(0, Math.floor(next))
    if (!Number.isFinite(target) || mutation.current || busy.current || loading || target === page) return
    cancelReads()
    setPhotos([])
    setLoading(true)
    setPage(target)
  }
  return { photos, total, loading, uploading, moderating, error: error || loadError, loadError, notice, page, hasMore, changePage, addFiles, removePhoto, moderatePhoto, moderatePhotos, refresh: refreshManually }
}
