export const TARIFF_IDS = ['adulto', 'puber', 'ninos', 'park-auto', 'park-mototaxi', 'park-moto']
export function tariffChange(input) {
  if (input?.action === 'save' && TARIFF_IDS.includes(input.id) && typeof input.price === 'number' && Number.isFinite(input.price) && input.price >= 0 && input.price <= 999) {
    return { action: 'save', id: input.id, price: input.price }
  }
  if (input?.action === 'reset' && Array.isArray(input.ids) && input.ids.length <= TARIFF_IDS.length && input.ids.every(id => TARIFF_IDS.includes(id))) {
    return { action: 'reset', ids: [...new Set(input.ids)] }
  }
  throw new Error('Tarifa inválida.')
}
