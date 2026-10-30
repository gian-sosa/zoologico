import { dataOrThrow as result } from '../../../core/database/result.mjs'

const BUCKET = 'visitor-photos'

export function photosRepository(db) {
  return {
    find: id => result(db.from('visitor_photos').select('id,owner_id,object_path,status,deletion_requested').eq('id', id).maybeSingle()),
    reserve: record => result(db.from('visitor_photos').insert(record)),
    upload: (path, bytes) => result(db.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/webp', upsert: false, cacheControl: '3600' })),
    confirm: id => result(db.from('visitor_photos').update({ status: 'pending' }).eq('id', id).eq('status', 'uploading').select('id').maybeSingle()),
    change(photo, updates, checkDeletion) {
      let query = db.from('visitor_photos').update(updates).eq('id', photo.id).eq('status', photo.status)
      if (checkDeletion) query = query.eq('deletion_requested', photo.deletion_requested)
      return result(query.select('id'))
    },
    removeObject: path => result(db.storage.from(BUCKET).remove([path])),
    remove: id => result(db.from('visitor_photos').delete().eq('id', id).eq('status', 'deleting')),
    incomplete: cutoff => result(db.from('visitor_photos').select('id,object_path,status')
      .or(`status.eq.deleting,and(status.eq.uploading,created_at.lt.${cutoff})`).order('created_at').limit(100)),
  }
}
