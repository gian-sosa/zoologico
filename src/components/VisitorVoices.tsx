import { useEffect, useRef, useState } from 'react'
import { VISITOR_VOICES } from '../features/zoo/visitor-voices'

/**
 * Testimonios reales de la encuesta presencial, en un marquee continuo.
 * El movimiento corre solo mientras la sección es visible y la pestaña está
 * activa; se pausa mientras el puntero o el foco la recorren. Si el sistema
 * pide menos movimiento, la pista queda estática.
 */
export default function VisitorVoices() {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [inViewport, setInViewport] = useState(false)
  const [documentVisible, setDocumentVisible] = useState(() => document.visibilityState === 'visible')
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const listener = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    query.addEventListener('change', listener)
    return () => query.removeEventListener('change', listener)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const observer = new IntersectionObserver((entries) => setInViewport(entries[0]?.isIntersecting ?? false))
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const update = () => setDocumentVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  const running = !reducedMotion && inViewport && documentVisible

  return (
    <section ref={sectionRef} aria-labelledby="voices-heading" className="home-voices">
      <div className="home-voices-heading home-container">
        <h2 id="voices-heading">Hay paseos que<br /><span>se vuelven recuerdos.</span></h2>
      </div>
      <div className={`home-voices-clip ${running ? 'is-running' : 'is-paused'}`} role="region" aria-label="Comentarios de visitantes" tabIndex={0}>
        <div className="home-voices-track-set">
          {[false, true].map((clone) => (
            <ul key={String(clone)} aria-hidden={clone} className="home-voices-track">
              {VISITOR_VOICES.map((voice) => (
                <li key={voice.name} className="home-voice">
                  <figure>
                    <blockquote><p>{voice.quote}</p></blockquote>
                    <figcaption>{voice.name}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
