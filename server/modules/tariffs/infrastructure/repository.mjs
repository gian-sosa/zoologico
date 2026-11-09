export function tariffsRepository(db) {
  return {
    async save(id, price) {
      const { error } = await db.from('tariff_overrides').upsert({ id, price })
      if (error) throw error
    },
    async saveMany(tariffs) {
      // Un único INSERT ... ON CONFLICT: PostgREST confirma o revierte todo el lote.
      const { error } = await db.from('tariff_overrides').upsert(tariffs, { onConflict: 'id' })
      if (error) throw error
    },
    async reset(ids) {
      const { error } = await db.from('tariff_overrides').delete().in('id', ids)
      if (error) throw error
    },
  }
}
