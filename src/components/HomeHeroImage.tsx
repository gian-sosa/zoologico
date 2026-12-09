import { useEffect, useRef, useState } from 'react'

const HERO_IMAGES = [
  {
    src: '/home/bienvenida.webp',
    alt: 'Halcón peregrino posado sobre una roca cubierta de musgo',
    width: 1672,
    height: 941,
  },
  {
    src: '/home/bienvenida1.webp',
    alt: 'Jaguar avanzando entre la vegetación de la selva',
    width: 1957,
    height: 804,
  },
]

const ROTATION_MS = 5000
/** Debe coincidir con la duración de la transición en HomePage.css. */
const FADE_MS = 1600

/**
 * Portada del home: alterna las dos fotografías cada 5 s con controles interactivos.
 * La imagen actual queda siempre opaca debajo y la siguiente se funde encima,
 * de modo que nunca se transparenta el fondo del contenedor (sin destello claro).
 * Con `prefers-reduced-motion` activo no descarga la segunda hasta pedirla.
 */
export default function HomeHeroImage() {
  const [frame, setFrame] = useState(0)
  const [loadSecond, setLoadSecond] = useState(false)
  const secondReady = useRef(false)
  const [manualSecond, setManualSecond] = useState(false)
  const [fading, setFading] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const listener = (event: MediaQueryListEvent) => setReducedMotion(event.matches)
    query.addEventListener('change', listener)
    return () => query.removeEventListener('change', listener)
  }, [])

  useEffect(() => {
    if (reducedMotion) return
    // Evita competir con la portada y el texto durante la carga inicial.
    const timer = window.setTimeout(() => setLoadSecond(true), 2200)
    return () => window.clearTimeout(timer)
  }, [reducedMotion])

  useEffect(() => {
    if (reducedMotion) return
    let fadeTimer: number | undefined
    const rotation = window.setInterval(() => {
      if (!secondReady.current) return
      setFading(true)
      fadeTimer = window.setTimeout(() => {
        setFrame((current) => (current + 1) % HERO_IMAGES.length)
        setFading(false)
      }, FADE_MS)
    }, ROTATION_MS)
    return () => {
      window.clearInterval(rotation)
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer)
    }
  }, [reducedMotion])

  return (
    <>
      {HERO_IMAGES.map((image, index) => {
        if (index === 1 && !loadSecond) return null
        const isBase = index === frame
        return (
          <img
            key={image.src}
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            onLoad={index === 1 ? () => {
              secondReady.current = true
              if (manualSecond) setFrame(1)
            } : undefined}
            fetchPriority={index === 0 ? 'high' : 'low'}
            aria-hidden={!isBase}
            className={`home-hero-image${isBase ? ' is-base' : ''}${!isBase && fading ? ' is-fading' : ''}`}
          />
        )
      })}
      <div className="home-hero-slides-indicator" role="group" aria-label="Fotografías de portada">
        {HERO_IMAGES.map((image, index) => (
          <button
            key={image.src}
            type="button"
            onClick={() => {
              setManualSecond(index === 1)
              if (index === 1) setLoadSecond(true)
              if (index === 0 || secondReady.current) setFrame(index)
            }}
            aria-label={`Ver fotografía ${index + 1}: ${image.alt}`}
            aria-current={index === frame ? 'true' : undefined}
            className={`home-hero-dot${index === frame ? ' is-active' : ''}`}
          />
        ))}
      </div>
    </>
  )
}
