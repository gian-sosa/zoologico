import { useState } from 'react'
import { HOME_VIDEO } from '../features/zoo/home-video'

/**
 * Video informativo del parque con carga diferida: primero se muestra la
 * miniatura y el reproductor de YouTube recién se inserta al pulsar el botón.
 * Así la página no carga scripts ni cookies de terceros hasta que se pide.
 */
export default function HomeVideo() {
  const [playing, setPlaying] = useState(false)

  return (
    <section aria-labelledby="video-heading" className="home-video home-container">
      <div className="home-section-heading home-video-heading">
        <h2 id="video-heading">Conoce el parque en video.</h2>
        <p>Un recorrido audiovisual por La Totorilla.</p>
      </div>
      <div className="home-video-grid">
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
                <img src={HOME_VIDEO.thumbnailUrl} alt="" width="1280" height="720" loading="lazy" />
                <span className="home-video-play-badge" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z" /></svg>
                </span>
              </button>
            )}
          </div>
        </figure>
        <div className="home-video-notes">
          <dl>
            <div>
              <dt>Video</dt>
              <dd>{HOME_VIDEO.title}</dd>
            </div>
            <div>
              <dt>Publicado por</dt>
              <dd>{HOME_VIDEO.channel}</dd>
            </div>
          </dl>
          <a href={HOME_VIDEO.watchUrl} target="_blank" rel="noopener noreferrer" className="home-inline-link home-video-link">
            Ver en YouTube<span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </div>
      </div>
    </section>
  )
}
