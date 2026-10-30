export function catalogRepository(db) {
  return {
    async read(admin) {
      const { data, error } = await db.rpc('zoo_catalog_read', { p_admin: admin })
      if (error) throw error
      return data
    },
    async change({ action, record, version }, actor) {
      const { error } = await db.rpc('zoo_catalog_change', { p_action: action, p_record: record, p_expected: version, p_actor: actor })
      if (error) throw error
    },
    async upload(path, data, contentType) {
      const bucket = db.storage.from('species-media')
      const { error } = await bucket.upload(path, data, { contentType, upsert: false, cacheControl: '31536000' })
      if (error) throw error
      return bucket.getPublicUrl(path).data.publicUrl
    },
  }
}
