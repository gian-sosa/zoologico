import { dataOrThrow as result } from '../../../core/database/result.mjs'

export function claimsRepository(db) {
  return {
    insert: values => result(db.from('consumer_claims').insert(values).select('*').single()),
    findSubmission: key => result(db.from('consumer_claims').select('*').eq('submission_key', key).single()),
    pending: () => result(db.from('consumer_claims').select('*').eq('receipt_email_status', 'pending').order('created_at').limit(50)),
  }
}
