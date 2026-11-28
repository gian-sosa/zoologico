import { SITE } from './site.ts'

export interface PageMetadata { title: string; description: string }

const pages: Record<string, readonly [string, string]> = {
  '/': ['Inicio', 'Planifica tu visita al Parque Zoológico La Totorilla en Ayacucho. Consulta horarios, tarifas, ubicación, mapa del parque y fichas educativas de nuestra fauna.'],
  '/entradas': ['Entradas y tarifas', 'Consulta las tarifas de ingreso y parqueo, el horario y las recomendaciones para visitar La Totorilla.'],
  '/explorar': ['Explorar el zoológico', 'Recorre el croquis de La Totorilla, busca una especie por nombre o recinto y abre su ficha educativa.'],
  '/nosotros': ['Nosotros', 'Conoce al equipo del Zoológico La Totorilla: las personas, sus ocupaciones y su labor en el zoológico.'],
  '/politica-de-privacidad': ['Política de Privacidad', 'Información sobre el tratamiento de datos personales, servicios utilizados y derechos en la plataforma de La Totorilla.'],
  '/condiciones-de-servicio': ['Condiciones de Servicio', 'Condiciones de uso de la plataforma, contenidos, Mesa de Partes y Libro de Reclamaciones de La Totorilla.'],
  '/mesadepartes': ['Mesa de Partes', 'Presenta solicitudes y documentos dirigidos al Parque Zoológico La Totorilla.'],
  '/libro-de-reclamaciones': ['Libro de Reclamaciones', 'Consulta el Libro de Reclamaciones de La Totorilla y registra un reclamo o queja cuando el canal esté habilitado.'],
  '/administracion': ['Acceso interno', 'Acceso restringido al personal autorizado del Parque Zoológico La Totorilla.'],
  '/administracion/panel': ['Panel de gestión', 'Panel de gestión para el personal autorizado de La Totorilla.'],
}

export function getPageMetadata(pathname: string): PageMetadata {
  const path = pathname === '/' ? pathname : pathname.replace(/\/+$/, '')
  const page = pages[path]
  if (page) return { title: path === '/' ? `${SITE.name} - Ayacucho` : `${page[0]} | ${SITE.name}`, description: page[1] }
  if (path.startsWith('/fauna/')) return { title: `Ficha de fauna | ${SITE.name}`, description: 'Conoce el hábitat, la alimentación y los datos educativos de la fauna de La Totorilla.' }
  return getNotFoundMetadata()
}

export function getNotFoundMetadata(): PageMetadata {
  return { title: `Página no encontrada | ${SITE.name}`, description: 'Esta página no existe. Vuelve al inicio de La Totorilla para consultar información de visita y explorar su fauna.' }
}
