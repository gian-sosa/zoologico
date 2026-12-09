import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test as base, expect } from '@playwright/test'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import sharp from 'sharp'
import { createServer } from 'vite'
import { localApiPlugin } from '../../server/vite-api.mjs'
import { identity, roles, seedDatabase, seedPhoto, visitor } from './persistence.mjs'
import { transport } from './transport.mjs'

const root = fileURLToPath(new URL('../..',import.meta.url))
const host = '127.0.0.1'
const service = 'fixture-service-only'
const anonKey = 'fixture-public-only'
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')

export const test = base.extend({
  // Playwright requiere desestructurar la lista de fixtures, aunque esté vacía.
  // oxlint-disable-next-line eslint/no-empty-pattern
  zoo: [async ({}, runScenario) => {
    const cacheDir = await mkdtemp(join(tmpdir(),'totorilla-e2e-'))
    let db, vite
    let baseURL
    const fetch = globalThis.fetch
    const env = {
      SUPABASE_URL:'', SUPABASE_SERVICE_ROLE_KEY:service, VITE_ADMIN_EMAIL_DOMAIN:'unsch.edu.pe',
      CLAIMS_PROVIDER_NAME:'Zoológico de prueba', CLAIMS_PROVIDER_RUC:'00000000000',
      CLAIMS_PROVIDER_ADDRESS:'Dirección sintética', CLAIMS_PRIVACY_EMAIL:'privacidad@example.test',
      CLAIMS_PRIVACY_NOTICE:'Aviso sintético de privacidad.', RESEND_API_KEY:'fixture-inert-key',
      CLAIMS_EMAIL_FROM:'no-enviar@example.test',
    }
    const saved = Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]))
    try {
      db = await seedDatabase()
      const objects = new Map()
      objects.set('nosotros/'+seedPhoto, await sharp({ create:{ width:40,height:40,channels:3,background:'#427745' } }).webp().toBuffer())
      const sessions = new Map()
      const makeSession = key => {
        assert.ok(Object.hasOwn(roles,key) || key === visitor)
        const user = identity(key)
        const exp = Math.floor(Date.now()/1000)+3600
        const access_token = encode({ alg:'HS256',typ:'JWT' })+'.'+encode({ sub:user.id, exp })+'.'+randomUUID()
        const session = { user, access_token, refresh_token:randomUUID(), expires_in:3600, expires_at:exp, token_type:'bearer' }
        sessions.set(access_token,session)
        return session
      }
      Object.assign(process.env,env)
      vite = await createServer({
        root, cacheDir, configFile:false, envDir:false,
        define:{ 'import.meta.env.VITE_SUPABASE_URL':'window.location.origin', 'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify(anonKey), 'import.meta.env.VITE_ADMIN_EMAIL_DOMAIN':'"unsch.edu.pe"' },
        plugins:[react(),tailwindcss(),{ name:'e2e-supabase-contract',configureServer(server) {
          server.middlewares.use('/__test-session-bootstrap', (_req,res)=>{ res.setHeader('content-type','text/html'); res.end('<!doctype html><title>Sesión sintética</title>') })
          server.middlewares.use(transport({ db,objects,sessions,service,anonymous:()=>makeSession(visitor) }))
        } },localApiPlugin({})],
        server:{ host,port:0,hmr:false,ws:false },
      })
      await vite.listen()
      baseURL = 'http://'+host+':'+vite.httpServer.address().port
      process.env.SUPABASE_URL = baseURL
      globalThis.fetch = (request,init) => {
        const url = new URL(request instanceof Request ? request.url : request)
        assert.equal(url.origin,baseURL,'La suite bloquea red no local desde el backend')
        return fetch(request,{ ...init, redirect:'error' })
      }
      const guard = async context => {
        await context.routeWebSocket('**/*',socket=>socket.close())
        await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort('blockedbyclient'))
      }
      const session = async (page,key) => {
        // Una sola vez por invocación: no resembra una sesión después de cerrar sesión o recargar.
        await page.goto(baseURL+'/__test-session-bootstrap')
        await page.evaluate(({ value })=>sessionStorage.setItem('sb-127-auth-token',JSON.stringify(value)),{ value:makeSession(key) })
      }
      await runScenario({ baseURL, db, objects, guard, session })
    } finally {
      globalThis.fetch = fetch
      for (const [key,value] of Object.entries(saved)) {
        if (value === undefined) delete process.env[key]
        else process.env[key] = value
      }
      const cleanup = await Promise.allSettled([vite?.close(),db?.close()])
      await rm(cacheDir,{ recursive:true,force:true })
      const failedCleanup = cleanup.find(result=>result.status === 'rejected')
      assert.ok(!failedCleanup, 'No se pudo cerrar el entorno efímero: ' + failedCleanup?.reason)
    }
  },{ timeout:45_000 }],
  page: async ({ context,zoo },runScenario,testInfo) => {
    await zoo.guard(context)
    const page = await context.newPage()
    const errors = []
    page.on('pageerror',error=>errors.push(error.message))
    await runScenario(page)
    if (testInfo.status !== 'passed') return
    expect(errors,'Excepciones JavaScript sin tratar').toEqual([])
    const png = testInfo.outputPath('aprobado.png')
    await page.screenshot({ path:png,timeout:5000 })
    await testInfo.attach('Estado aprobado',{ path:png,contentType:'image/png' })
  },
})
export { expect }
