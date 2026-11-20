import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { useVisitorPhotos } from '../application/index'
import { CheckIcon, XIcon } from '../../../components/icons.tsx'

type PhotosApi = ReturnType<typeof useVisitorPhotos>

interface PhotoWallProps {
  api: PhotosApi
}

export default function PhotoWall({ api }: PhotoWallProps) {
  const { photos, total, loading, uploading, moderating, error, loadError, notice, page, hasMore, changePage, refresh, addFiles, removePhoto } = api
  const [author, setAuthor] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function showPage(next: number) {
    changePage(next)
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    await addFiles(files, author)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      <form aria-labelledby="photo-upload-heading" className="photo-upload" onSubmit={(event) => event.preventDefault()}>
        <div className="photo-upload-main">
          <div className="photo-upload-heading">
            <div>
              <h2 id="photo-upload-heading">Comparte<br /> tus fotos.</h2>
              <p>Tus momentos favoritos del zoológico también son parte de nuestra comunidad.</p>
            </div>
          </div>

          <div className="photo-upload-fields" data-scroll-reveal>
            <label htmlFor="photo-author">Tu nombre <span>(opcional)</span></label>
            <input
              id="photo-author"
              type="text"
              value={author}
              maxLength={40}
              disabled={uploading}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="¿Cómo te llamas?"
              autoComplete="name"
            />
            <div className="photo-upload-selection">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="discovery-button"
              >
                {uploading ? <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity=".3" />
                  <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5">
                  <path d="M20 6h-4l-2-3h-4L8 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>}
                {uploading ? 'Subiendo fotos…' : 'Elegir y subir fotos'}
              </button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFiles}
              disabled={uploading}
              hidden
              aria-label="Seleccionar fotos del zoológico"
            />
          </div>
        </div>
      </form>

      {error && <p role="alert" className="discovery-feedback discovery-feedback--error">{error}</p>}
      {notice && <p role="status" className="discovery-feedback discovery-feedback--success photo-notice"><CheckIcon className="size-5" />{notice}</p>}

      <section id="fotos" aria-labelledby="fotos-heading" aria-busy={loading} className="community-gallery">
        <div className="community-gallery-heading" data-scroll-reveal>
          <h2 ref={headingRef} tabIndex={-1} id="fotos-heading">Recuerdos de<br /><span>la comunidad.</span></h2>
          <div className="community-gallery-controls">
            <p aria-live="polite">{loading ? 'Cargando…' : loadError ? 'Carga no confirmada' : `${total ?? photos.length} ${(total ?? photos.length) === 1 ? 'foto' : 'fotos'}`}</p>
            <button type="button" disabled={loading || uploading || moderating} onClick={() => void refresh()} className="discovery-button discovery-button--outline">{loadError ? 'Reintentar carga de fotos' : 'Actualizar fotos'}</button>
          </div>
        </div>

        {loading && photos.length === 0 ? (
          <div className="community-gallery-message"><p role="status">Cargando fotos de la comunidad…</p></div>
        ) : photos.length === 0 && loadError ? (
          <div className="community-gallery-message">
            <h3>No pudimos cargar las fotos.</h3>
            <p>Usa «Reintentar carga de fotos» para volver a intentarlo.</p>
          </div>
        ) : photos.length === 0 ? (
          <div className="photo-empty" data-scroll-reveal>
            <div>
              <h3>Tu foto puede ser la primera</h3>
              <p>Súbela y la verás aquí cuando sea aprobada.</p>
            </div>
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="discovery-button">Compartir una foto</button>
          </div>
        ) : (
          <ul className="community-photo-grid">
            {photos.map((photo, index) => (
              <li key={photo.id} className="community-photo" data-scroll-reveal="media" data-scroll-order={index % 3}>
                <figure>
                  <img src={photo.url} alt={`Foto de ${photo.author}`} loading="lazy" width={400} height={400} />
                  <figcaption className="community-photo-author">
                    <span>{photo.author}</span>
                    {photo.deletion_requested && <small>Eliminación en revisión</small>}
                  </figcaption>
                </figure>
                {photo.canDelete && <button
                  type="button"
                  onClick={() => removePhoto(photo.id)}
                  disabled={photo.deletion_requested || moderating || uploading}
                  aria-label={photo.deletion_requested ? 'Eliminación pendiente de revisión' : `Solicitar eliminación de foto de ${photo.author}`}
                  title={photo.deletion_requested ? 'Eliminación pendiente' : 'Solicitar eliminación'}
                  className="community-photo-delete"
                ><XIcon className="size-4" /></button>}
              </li>
            ))}
          </ul>
        )}
        {(page > 0 || hasMore) && <nav aria-label="Páginas de fotos" className="community-pagination">
          <button type="button" disabled={page === 0 || loading || uploading || moderating} onClick={() => showPage(page - 1)} className="discovery-button discovery-button--outline">Anterior</button>
          <p role="status">Página {page + 1}{total !== null && ` de ${Math.max(1, Math.ceil(total / 100))}`}</p>
          <button type="button" disabled={!hasMore || loading || uploading || moderating} onClick={() => showPage(page + 1)} className="discovery-button discovery-button--outline">Siguiente</button>
        </nav>}
      </section>
    </div>
  )
}
