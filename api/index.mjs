import { backend } from '../server/app/bootstrap.mjs'

export const config = { api: { bodyParser: false } }
export default backend.handle
