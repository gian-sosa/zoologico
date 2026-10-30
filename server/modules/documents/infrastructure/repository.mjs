import { dataOrThrow as result } from '../../../core/database/result.mjs'

export function documentsRepository(db) {
  return {
    find: id => result(db.from('discount_requests').select('attachment_path').eq('id', id).maybeSingle()),
    removeObject: path => result(db.storage.from('request-documents').remove([path])),
    remove: id => result(db.from('discount_requests').delete().eq('id', id)),
    reserve: values => result(db.from('discount_requests').insert(values)),
    upload: (path, bytes) => result(db.storage.from('request-documents').upload(path, bytes, { contentType: 'application/pdf', upsert: false, cacheControl: '0' })),
    receive: id => result(db.from('discount_requests').update({ submission_status: 'received' }).eq('id', id)),
  }
}
