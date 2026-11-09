/** El cero explícito es válido; un campo vacío no significa GRATIS. */
export function parseTariffPrice(raw: string): number | null {
  if (!raw.trim()) return null
  const price = Number(raw)
  return Number.isFinite(price) && price >= 0 && price <= 999
    && Math.abs(price * 100 - Math.round(price * 100)) < 1e-7 ? price : null
}
