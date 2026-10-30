import { serverClient } from './core/database/client.mjs'
import { claimsModule } from './modules/claims/index.mjs'

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.RESEND_API_KEY || !process.env.CLAIMS_EMAIL_FROM) throw new Error('Missing server mail configuration')
const { count, pending } = await claimsModule({ client: serverClient }).retry()
console.log(`Receipts processed: ${count}. Still pending: ${pending}.`)
if (pending) process.exitCode = 1
