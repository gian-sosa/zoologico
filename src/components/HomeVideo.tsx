import { useState } from 'react'
import { HOME_VIDEO } from '../features/zoo/home-video'

/**
 * Video informativo del parque con carga diferida: primero se muestra la
 * miniatura y el reproductor de YouTube recién se inserta al pulsar el botón.
 * Así la página no carga scripts ni cookies de terceros hasta que se pide.
 */
export default function HomeVideo() {
  const [playing, setPlaying] = useState(false)
  const [thumbnailFailed, setThumbnailFailed] = useState(false)

  return (
    <section aria-label={`Video: ${HOME_VIDEO.title}`} className="home-video" data-home-reveal="media">
      <figure className="home-video-figure">
        <div className="home-video-frame">
          {playing ? (
            <iframe
              src={`${HOME_VIDEO.embedUrl}?autoplay=1&rel=0`}
              title={HOME_VIDEO.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="home-video-play"
              aria-label={`Reproducir video: ${HOME_VIDEO.title}`}
            >
              <img src={thumbnailFailed ? '/home/entrada.webp' : HOME_VIDEO.thumbnailUrl} onError={() => setThumbnailFailed(true)} alt="" width="1280" height="720" loading="lazy" />
              <span className="home-video-play-badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z" /></svg>
              </span>
            </button>
          )}
        </div>
      </figure>
    </section>
  )
}
