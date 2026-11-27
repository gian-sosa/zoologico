import { useEffect, useRef } from 'react'

/** Entradas al hacer scroll, sin ocultar contenido ni interferir con foco y anclas. */
export default function useScrollReveal() {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!root || motion.matches || !('IntersectionObserver' in window) || !('animate' in HTMLElement.prototype)) return

    const seen = new WeakSet<HTMLElement>()
    const measured = new WeakSet<HTMLElement>()
    const pending = new Set<HTMLElement>()
    const active = new Map<HTMLElement, Animation>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target as HTMLElement
        if (!pending.has(element)) continue
        if (!measured.has(element)) {
          measured.add(element)
          if (entry.boundingClientRect.top < window.innerHeight) {
            reveal(element)
            continue
          }
        }
        if (!entry.isIntersecting) continue
        observer.unobserve(element)
        pending.delete(element)
        if (!root.contains(element) || motion.matches || element.contains(document.activeElement)) continue

        const item = element.dataset.scrollReveal === 'item'
        const fade = element.dataset.scrollReveal === 'fade'
        const media = element.dataset.scrollReveal === 'media'
        const mobile = window.matchMedia('(max-width: 639px)').matches
        const order = Math.min(3, Math.max(0, Number(element.dataset.scrollOrder) || 0))
        const distance = fade ? 0 : media ? (mobile ? 20 : 28) : (mobile ? 24 : 36)
        const scale = media ? (mobile ? .98 : .96) : 1
        const animation = element.animate([
          { opacity: 0, transform: `translateY(${distance}px) scale(${scale})` },
          { opacity: 1, transform: 'none' },
        ], {
          duration: media ? 1500 : fade ? 1000 : 1100,
          delay: item || media ? order * (mobile ? 100 : 140) : 0,
          easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
          fill: 'backwards',
        })
        active.set(element, animation)
        animation.onfinish = () => {
          active.delete(element)
          animation.cancel()
        }
      }
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' })

    const reveal = (element: HTMLElement) => {
      observer.unobserve(element)
      pending.delete(element)
      active.get(element)?.cancel()
      active.delete(element)
    }
    const register = (element: HTMLElement) => {
      if (seen.has(element)) return
      seen.add(element)
      // No repetir entradas al cargar, restaurar scroll o filtrar resultados visibles.
      if (motion.matches) return
      pending.add(element)
      observer.observe(element)
    }
    const scan = (element: HTMLElement) => {
      if (element.matches('[data-scroll-reveal]')) register(element)
      element.querySelectorAll<HTMLElement>('[data-scroll-reveal]').forEach(register)
    }
    const revealTarget = (target: HTMLElement) => {
      for (const element of [...pending, ...active.keys()]) {
        if (element.contains(target) || target.contains(element)) reveal(element)
      }
    }
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) revealTarget(event.target)
    }
    const revealHash = () => {
      let target: HTMLElement | null
      try { target = document.getElementById(decodeURIComponent(window.location.hash.slice(1))) }
      catch { return }
      if (target && root.contains(target)) revealTarget(target)
    }
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => { if (node instanceof HTMLElement) scan(node) })
      }
      for (const element of [...pending, ...active.keys()]) {
        if (!root.contains(element)) reveal(element)
      }
      revealHash()
    })
    const onMotionChange = () => {
      if (!motion.matches) return
      observer.disconnect()
      mutations.disconnect()
      for (const element of [...pending, ...active.keys()]) reveal(element)
    }

    scan(root)
    revealHash()
    mutations.observe(root, { childList: true, subtree: true })
    root.addEventListener('focusin', onFocus)
    window.addEventListener('hashchange', revealHash)
    motion.addEventListener('change', onMotionChange)

    return () => {
      observer.disconnect()
      mutations.disconnect()
      root.removeEventListener('focusin', onFocus)
      window.removeEventListener('hashchange', revealHash)
      motion.removeEventListener('change', onMotionChange)
      active.forEach((animation) => animation.cancel())
    }
  }, [])

  return rootRef
}
