const optimized: Record<string, string> = {
  '/vizcacha.png': 'vizcacha',
  '/alpaca.png': 'alpaca',
  '/vicuna.png': 'vicuna',
  '/venado.png': 'venado',
}

/** Las rutas personalizadas siguen funcionando sin transformaciones implícitas. */
export function animalImageSrc(source: string, thumbnail = false): string {
  const name = optimized[source]
  return name ? `/animals/${name}${thumbnail ? '-thumb' : ''}.webp` : source
}
