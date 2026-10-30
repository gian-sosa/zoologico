import { serverClient } from './core/database/client.mjs'
import { createIdentity } from './core/auth/identity.mjs'
import { photosModule } from './modules/photos/index.mjs'

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing server Supabase credentials')
const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
const count = await photosModule({ client: serverClient, identity: createIdentity }).cleanup(cutoff)
console.log(`Processed up to ${count} incomplete photo operations.`)
