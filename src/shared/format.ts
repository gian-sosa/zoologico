export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatDateES(iso: string): string {
  if (!iso) return ''
  // Las fechas de calendario no cambian de día; los instantes se muestran en Perú.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso)
  const date = new Date(dateOnly ? `${iso}T00:00:00Z` : iso)
  if (!Number.isFinite(date.getTime())) return ''
  if (dateOnly && date.toISOString().slice(0, 10) !== iso) return ''
  return date.toLocaleDateString('es-PE', {
    timeZone: dateOnly ? 'UTC' : 'America/Lima',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatPEN(value: number): string {
  return `S/ ${value.toFixed(2)}`
}
