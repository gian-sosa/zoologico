/** El cero explícito es válido; un campo vacío no significa GRATIS. */
export function parseTariffPrice(raw: string): number | null {
  if (!raw.trim()) return null
  const price = Number(raw)
  return Number.isFinite(price) && price >= 0 && price <= 999 ? price : null
}
