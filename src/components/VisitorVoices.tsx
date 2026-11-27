import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { VISITOR_VOICES } from '../features/zoo/visitor-voices'

const AUTO_SECONDS_PER_COPY = 100

function normalize(value: number, width: number) {
  return width > 0 ? ((value % width) + width) % width : 0
}

function paint(track: HTMLDivElement | null, offset: number) {
  if (track) track.style.transform = `translate3d(${-offset}px, 0, 0)`
}

/**
 * Testimonios reales de la encuesta presencial, en un carrusel continuo.
 * El avance automático corre solo mientras la sección es visible y la pestaña
 * está activa. Se puede arrastrar con el puntero o recorrer con las flechas;
 * al soltar, el movimiento automático se reanuda de inmediato.
 */
export default function VisitorVoices() {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [inViewport, setInViewport] = useState(false)
  const [documentVisible, setDocumentVisible] = useState(() => document.visibilityState === 'visible')
  const [dragging, setDragging] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef(0)
  const widthRef = useRef(0)
  const draggingRef = useRef(false)
  const hoveringRef = useRef(false)
  const keyboardFocusRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartOffsetRef = useRef(0)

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

  useEffect(() => {
    const track = trackRef.current
    const list = track?.querySelector<HTMLElement>('.home-voices-track')
    if (!track || !list) return
    const observer = new ResizeObserver((entries) => {
      // borderBoxSize incluye el espacio entre copias y se actualiza también
      // al cargar fuentes; evita medir y escribir layout en el mismo ciclo.
      const width = entries[0]?.borderBoxSize[0]?.inlineSize
      if (!width || width <= 0) return
      widthRef.current = width
      offsetRef.current = normalize(offsetRef.current, width)
      paint(track, offsetRef.current)
    })
    observer.observe(list, { box: 'border-box' })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reducedMotion || !inViewport || !documentVisible) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = Math.min(now - last, 64)
      last = now
      const canAdvance = !reducedMotion && inViewport && documentVisible
        && !draggingRef.current && !hoveringRef.current && !keyboardFocusRef.current
      const width = widthRef.current
      if (canAdvance && width > 0) {
        offsetRef.current = (offsetRef.current + (width / AUTO_SECONDS_PER_COPY) * (delta / 1000)) % width
        paint(trackRef.current, offsetRef.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reducedMotion, inViewport, documentVisible])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    draggingRef.current = true
    setDragging(true)
    dragStartXRef.current = event.clientX
    dragStartOffsetRef.current = offsetRef.current
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    const width = widthRef.current
    if (width <= 0) return
    const next = dragStartOffsetRef.current - (event.clientX - dragStartXRef.current)
    offsetRef.current = normalize(next, width)
    paint(trackRef.current, offsetRef.current)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const width = widthRef.current
    if (width <= 0) return
    event.preventDefault()
    const firstVoice = trackRef.current?.querySelector<HTMLElement>('.home-voice')
    const list = trackRef.current?.querySelector<HTMLElement>('.home-voices-track')
    const gap = list ? Number.parseFloat(getComputedStyle(list).columnGap) : 0
    const step = (firstVoice?.getBoundingClientRect().width ?? 320) + (Number.isFinite(gap) ? gap : 0)
    const direction = event.key === 'ArrowRight' ? 1 : -1
    offsetRef.current = normalize(offsetRef.current + direction * step, width)
    paint(trackRef.current, offsetRef.current)
  }

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    keyboardFocusRef.current = event.currentTarget.matches(':focus-visible')
  }

  const handleBlur = () => {
    keyboardFocusRef.current = false
  }

  return (
    <section ref={sectionRef} aria-labelledby="voices-heading" className="home-voices">
      <div className="home-voices-heading home-container" data-home-reveal="rise">
        <h2 id="voices-heading">Hay paseos que<br /><span>se vuelven recuerdos.</span></h2>
      </div>
      <p id="voices-instructions" className="sr-only">Desliza horizontalmente o usa las flechas izquierda y derecha para recorrer los comentarios. El movimiento automático se detiene mientras interactúas y se reanuda al soltar.</p>
      <div
        className={`home-voices-clip${dragging ? ' is-dragging' : ''}`}
        data-home-reveal="fade"
        role="region"
        aria-label="Comentarios de visitantes"
        aria-describedby="voices-instructions"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') hoveringRef.current = true }}
        onPointerLeave={() => { hoveringRef.current = false }}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        <div ref={trackRef} className="home-voices-track-set">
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
