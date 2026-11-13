/** Video informativo del parque, publicado en el canal oficial de la UNSCH. */
export interface HomeVideoData {
  id: string
  title: string
  channel: string
  watchUrl: string
  embedUrl: string
  thumbnailUrl: string
}

export const HOME_VIDEO: HomeVideoData = {
  id: 'BmPK_IGapPQ',
  title: 'VISITA EL PARQUE ZOOLÓGICO LA TOTORILLA',
  channel: 'Universidad Nacional de San Cristóbal de Huamanga',
  watchUrl: 'https://www.youtube.com/watch?v=BmPK_IGapPQ',
  embedUrl: 'https://www.youtube-nocookie.com/embed/BmPK_IGapPQ',
  thumbnailUrl: 'https://i.ytimg.com/vi/BmPK_IGapPQ/maxresdefault.jpg',
}
