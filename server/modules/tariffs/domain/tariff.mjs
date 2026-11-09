export const TARIFF_IDS = ['adulto', 'puber', 'ninos', 'park-auto', 'park-mototaxi', 'park-moto']
const validTariff = (value) => value && TARIFF_IDS.includes(value.id)
  && typeof value.price === 'number' && Number.isFinite(value.price) && value.price >= 0 && value.price <= 999
  && Math.abs(value.price * 100 - Math.round(value.price * 100)) < 1e-7

export function tariffChange(input) {
  if (input?.action === 'save' && validTariff(input)) {
    return { action: 'save', id: input.id, price: input.price }
  }
  if (input?.action === 'save-many' && Array.isArray(input.tariffs)
    && input.tariffs.length > 0 && input.tariffs.length <= TARIFF_IDS.length
    && input.tariffs.every(validTariff)
    && new Set(input.tariffs.map(({ id }) => id)).size === input.tariffs.length) {
    return { action: 'save-many', tariffs: input.tariffs.map(({ id, price }) => ({ id, price })) }
  }
  if (input?.action === 'reset' && Array.isArray(input.ids) && input.ids.length <= TARIFF_IDS.length && input.ids.every(id => TARIFF_IDS.includes(id))) {
    return { action: 'reset', ids: [...new Set(input.ids)] }
  }
  throw new Error('Tarifa inválida.')
}
