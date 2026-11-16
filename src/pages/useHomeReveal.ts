import { useEffect, useRef } from 'react'

/** Entradas de Home: mejora progresiva, una sola vez y sin ocultar destinos de teclado. */
export default function useHomeReveal() {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!root || motion.matches || !('IntersectionObserver' in window)) return

    const elements = [...root.querySelectorAll<HTMLElement>('[data-home-reveal]')]
    // Lo que ya está en pantalla (o por encima al volver con un ancla) sigue visible.
    const pending = elements.filter((element) => element.getBoundingClientRect().top >= window.innerHeight)
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target as HTMLElement
        if (!entry.isIntersecting || element.dataset.homeRevealState !== 'pending') continue
        element.dataset.homeRevealState = 'entering'
        observer.unobserve(element)
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' })

    const reveal = (element: HTMLElement) => {
      element.dataset.homeRevealState = 'visible'
      observer.unobserve(element)
    }

    for (const element of pending) {
      element.dataset.homeRevealState = 'pending'
      observer.observe(element)
    }

    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return
      for (const element of elements) {
        if (element.contains(event.target)) reveal(element)
      }
    }
    const onAnimationEnd = (event: AnimationEvent) => {
      if (event.animationName === 'home-content-enter' && event.target instanceof HTMLElement) {
        reveal(event.target)
      }
    }
    const onMotionChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return
      elements.forEach(reveal)
      observer.disconnect()
    }
    const revealHash = () => {
      let id: string
      try { id = decodeURIComponent(window.location.hash.slice(1)) }
      catch { return }
      const target = document.getElementById(id)
      if (!target || !root.contains(target)) return
      for (const element of elements) {
        if (target.contains(element) || element.contains(target)) reveal(element)
      }
    }

    revealHash()
    root.addEventListener('focusin', onFocus)
    root.addEventListener('animationend', onAnimationEnd)
    window.addEventListener('hashchange', revealHash)
    motion.addEventListener('change', onMotionChange)

    return () => {
      observer.disconnect()
      root.removeEventListener('focusin', onFocus)
      root.removeEventListener('animationend', onAnimationEnd)
      window.removeEventListener('hashchange', revealHash)
      motion.removeEventListener('change', onMotionChange)
      elements.forEach((element) => { delete element.dataset.homeRevealState })
    }
  }, [])

  return rootRef
}
