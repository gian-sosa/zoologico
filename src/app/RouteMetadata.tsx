import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getNotFoundMetadata, getPageMetadata } from '../shared/page-metadata'
import type { PageMetadata } from '../shared/page-metadata'
import { SITE } from '../shared/site'

function applyMetadata(metadata: PageMetadata) {
  document.title = metadata.title
  const description = document.querySelector('meta[name="description"]')
  description?.setAttribute('content', metadata.description)
  for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
    document.querySelector(selector)?.setAttribute('content', metadata.title)
  }
  for (const selector of ['meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    document.querySelector(selector)?.setAttribute('content', metadata.description)
  }
  const canonical = new URL(window.location.pathname, 'https://www.zoototorilla.lat').href
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical)
  const privatePage = /^\/administracion(?:\/|$)/.test(window.location.pathname)
  document.querySelector('meta[name="robots"]')?.setAttribute('content',
    privatePage || metadata.title === getNotFoundMetadata().title
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large')
}

export default function RouteMetadata() {
  const { pathname } = useLocation()
  useEffect(() => {
    let active = true
    let unsubscribe: (()=>void)|undefined
    applyMetadata(getPageMetadata(pathname))
    if (pathname.startsWith('/fauna/')) {
      // Mantener el catálogo fuera del bundle inicial de las rutas generales.
      void import('../features/catalog/catalog.store').then(({ getCatalogSnapshot, subscribeCatalog, refreshCatalog }) => {
        if (!active) return
        let slug = ''
        try { slug = decodeURIComponent(pathname.slice('/fauna/'.length)).replace(/\/+$/, '') } catch { /* Ruta inválida. */ }
        const update=()=>{
          if(!active)return
          const animal=getCatalogSnapshot().data.species.find(s=>s.slug===slug&&s.publication==='published')?.profile
          applyMetadata(animal ? { title: `${animal.name} | ${SITE.name}`, description: `${animal.name}: ${animal.tagline}. Consulta su hábitat, alimentación, curiosidades y cuestionario educativo.` } : getNotFoundMetadata())
        }
        update();unsubscribe=subscribeCatalog(update);void refreshCatalog(false)
      }).catch(() => { /* La pantalla de error permite recargar si falla el chunk. */ })
    }
    return () => { active = false;unsubscribe?.() }
  }, [pathname])
  return null
}
