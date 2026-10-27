// Browser regression with the real AuthProvider and a fully simulated Supabase client.
// Usage: PLAYWRIGHT_MODULE=<file URL or module path> node scripts/verify-auth-security.mjs
// Start a fresh Vite server first; override TEST_BASE_URL if needed.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { seedCatalog } from '../src/features/catalog/catalog.seed.ts'

if (!process.env.PLAYWRIGHT_MODULE) throw new Error('Define PLAYWRIGHT_MODULE pointing to an installed Playwright module.')
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE)
const base = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:5186'
const appSource = await (await fetch(base + '/src/App.tsx')).text()
const mainSource = await (await fetch(base + '/src/main.tsx')).text()
const routerModule = appSource.match(/from ["']([^"']*react-router-dom\.js[^"']*)["']/)?.[1]
const authModule = appSource.match(/from ["']([^"']*auth\.context\.tsx[^"']*)["']/)?.[1]
// Las URLs de dependencias optimizadas llevan un hash que cambia al reoptimizar; derivarlas siempre del código servido.
const reactModule = mainSource.match(/from ["']([^"']*deps\/react\.js\?v=[^"']*)["']/)?.[1]
const reactDomModule = mainSource.match(/from ["']([^"']*deps\/react-dom_client\.js\?v=[^"']*)["']/)?.[1]
if (!routerModule || !authModule || !reactModule || !reactDomModule) throw new Error('Could not resolve Vite modules; start the Vite server first.')
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const checks = []
const errors = []

const stub = `
export const isSupabaseConfigured = true;
export const ADMIN_EMAIL_DOMAIN = 'unsch.edu.pe';
export const isAdminEmail = email => email?.endsWith('@unsch.edu.pe') ?? false;
const deferred = () => { let resolve, reject; const promise = new Promise((a,b)=>{resolve=a;reject=b}); return {promise,resolve,reject}; };
const options = window.__options ?? {};
const user = { id: 'fixture-user', email: 'fixture@unsch.edu.pe', is_anonymous: false, user_metadata: { full_name: 'María Elena Pérez García' } };
const f = window.__fixture = { user, signouts: [], members: [], oauth: [], listeners: [], initial: deferred() };
f.emit = (event, session = {user}) => f.listeners.forEach(cb => cb(event,session));
const client = {
  auth: {
    getSession: () => options.holdInitial ? f.initial.promise : Promise.resolve({data:{session:{user}},error:null}),
    onAuthStateChange: cb => { f.listeners.push(cb); return {data:{subscription:{unsubscribe:()=>{f.listeners=f.listeners.filter(x=>x!==cb)}}}} },
    signOut: scope => { const d=deferred(); f.signouts.push({...d,scope}); return d.promise; },
    signInWithOAuth: async input => { f.oauth.push(input); return {error:null}; },
  },
  from: table => {
    const q = {select:()=>q,eq:()=>q,order:()=>q,range:()=>q,limit:()=>q,
      maybeSingle:()=>{ const d=deferred();f.members.push(d);if(!options.holdMember)d.resolve({data:{user_id:user.id},error:null});return d.promise;},
      then: resolve => Promise.resolve({data:[],count:0,error:null}).then(resolve)};
    return q;
  }
};
export const getSupabase = () => client;
`

async function setup(options = {}, app = false, width = 1440) {
  const context = await browser.newContext({ viewport: { width, height: 1000 } })
  await context.addInitScript(value => { window.__options = value }, options)
  // No real external requests, tokens, database writes or OAuth redirects.
  await context.route(url => url.origin !== base, route => route.fulfill({ json: [] }))
  await context.route(url => url.pathname.startsWith('/api/'), route => route.fulfill({ json: { ready: false, provider: {} } }))
  await context.route(url => url.pathname === '/api/fauna', route => route.fulfill({ json: seedCatalog }))
  await context.route(url => url.pathname === '/src/shared/supabase.ts', route => route.fulfill({ contentType: 'text/javascript', body: stub }))
  await context.route(url => url.pathname === '/__auth-test', route => route.fulfill({ contentType: 'text/html', headers, body: `
    <div id="root"></div><script type="module">
      import RefreshRuntime from '/@react-refresh';
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;
      window.__vite_plugin_react_preamble_installed__=true;
    </script><script type="module" src="/__auth-entry.js"></script>` }))
  await context.route(url => url.pathname === '/__auth-entry.js', route => route.fulfill({ contentType: 'text/javascript', body: `
    import React from '${reactModule}';
    import ReactDOM from '${reactDomModule}';
    import {AuthProvider,useAuth} from '${authModule}';
    ${app ? `import App from '/src/App.tsx'; import {BrowserRouter} from '${routerModule}'; import '/src/index.css';` : ''}
    function Probe(){window.__auth=useAuth();return null;}
    ${app ? "history.replaceState(null,'','/administracion/panel');" : ''}
    ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(React.StrictMode,null,
      React.createElement(AuthProvider,null,React.createElement(Probe),${app ? 'React.createElement(BrowserRouter,null,React.createElement(App))' : 'null'})));
  ` }))
  const page = await context.newPage()
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message) })
  await page.goto(base + '/__auth-test')
  await page.waitForFunction(() => window.__auth && window.__fixture)
  return { context, page }
}
const settled = page => page.waitForFunction(() => !window.__auth.loading)
const state = page => page.evaluate(() => ({ role: __auth.role, loading: __auth.loading, loggingOut: __auth.loggingOut, error: __auth.logoutError }))
const start = page => page.evaluate(() => {
  const first = __auth.logout(), second = __auth.logout();
  window.__samePromise = first === second;
  first.then(value => {window.__result = value});
})
const finish = async (page, failure = false, signedOut = false, reject = false) => {
  await page.waitForFunction(() => __fixture.signouts.length > 0)
  await page.evaluate(({failure,signedOut,reject}) => {
    if (signedOut) __fixture.emit('SIGNED_OUT', null);
    const pending = __fixture.signouts.at(-1);
    if(reject) pending.reject(new Error('Simulated failure'));
    else pending.resolve({error: failure ? new Error('Simulated failure') : null});
  }, {failure,signedOut,reject})
  await settled(page)
}

try {
  {
    const {context,page} = await setup()
    await settled(page)
    assert.equal((await state(page)).role, 'administrador')
    await start(page)
    await page.waitForFunction(() => __auth.loggingOut)
    assert.equal(await page.evaluate(() => __samePromise), true)
    assert.equal(await page.evaluate(() => __fixture.signouts.length), 1)
    assert.deepEqual(await page.evaluate(() => __fixture.signouts[0].scope), {scope:'local'})
    await finish(page)
    assert.equal((await state(page)).role, 'visitante')
    assert.equal(await page.evaluate(() => __result), true)
    checks.push('AuthProvider real: single-flight, loading, alcance local y éxito sin depender del evento SIGNED_OUT')
    await context.close()
  }
  for (const signedOut of [false,true]) {
    const {context,page} = await setup()
    await settled(page)
    await start(page)
    await finish(page,true,signedOut,!signedOut)
    const failed = await state(page)
    assert.ok(failed.error)
    assert.equal(failed.loggingOut,false)
    assert.equal(failed.role,signedOut?'visitante':'administrador')
    await start(page)
    await page.waitForFunction(() => __fixture.signouts.length === 2)
    await finish(page)
    assert.equal((await state(page)).error,null)
    assert.equal((await state(page)).role,'visitante')
    checks.push('AuthProvider real: fallo '+(signedOut?'con':'sin')+' SIGNED_OUT y reintento')
    await context.close()
  }
  {
    const {context,page} = await setup({holdMember:true})
    await page.waitForFunction(() => __fixture.members.length > 0)
    await start(page)
    await page.evaluate(() => __fixture.emit('TOKEN_REFRESHED'))
    await finish(page)
    await page.evaluate(() => __fixture.members.forEach(d=>d.resolve({data:{user_id:'fixture-user'},error:null})))
    // Let both queued event callbacks and late query continuations run.
    await page.evaluate(() => new Promise(resolve=>setTimeout(resolve,30)))
    assert.equal((await state(page)).role,'visitante')
    checks.push('AuthProvider real: respuesta administrativa tardía y evento durante logout no restauran permisos')
    await context.close()
  }
  {
    const {context,page} = await setup({holdInitial:true})
    await start(page)
    await finish(page,true)
    assert.equal((await state(page)).loading,false)
    await page.evaluate(() => __fixture.initial.resolve({data:{session:{user:__fixture.user}},error:null}))
    await page.evaluate(() => new Promise(resolve=>setTimeout(resolve,30)))
    assert.equal((await state(page)).role,'visitante')
    checks.push('AuthProvider real: fallo durante carga inicial no deja loading bloqueado ni admite sesión antigua')
    await context.close()
  }
  {
    const {context,page} = await setup()
    await settled(page)
    await page.evaluate(() => {
      __fixture.emit('SIGNED_IN');
      __auth.logout().then(value=>{window.__result=value});
    })
    await finish(page)
    await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,30)))
    assert.equal((await state(page)).role,'visitante')
    checks.push('AuthProvider real: evento diferido anterior al logout no restaura una sesión antigua')
    await context.close()
  }
  for (const width of [390,1440]) {
    const {context,page} = await setup({},true,width)
    await page.getByRole('heading',{name:'Panel de gestión',exact:true}).waitFor()
    await page.getByRole('button',{name:'Cerrar sesión',exact:true}).first().click()
    await finish(page,true)
    await page.getByRole('button',{name:'Reintentar cierre de sesión',exact:true}).waitFor()
    assert.equal(new URL(page.url()).pathname,'/administracion')
    assert.equal(await page.getByRole('alert').count(),1)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if (process.env.TEST_SCREENSHOT_DIR) await page.screenshot({path:join(process.env.TEST_SCREENSHOT_DIR,`security-logout-error-${width}.png`),fullPage:true})
    await page.getByRole('button',{name:'Reintentar cierre de sesión',exact:true}).click()
    await page.waitForFunction(()=>__fixture.signouts.length===2)
    await finish(page,false,true)
    await page.getByRole('button',{name:'Continuar con Google'}).click()
    await page.waitForFunction(()=>__fixture.oauth.length===1)
    assert.equal(await page.evaluate(()=>__fixture.oauth[0].provider),'google')
    assert.ok(await page.evaluate(()=>__fixture.oauth[0].options.redirectTo.endsWith('/administracion/panel')))
    checks.push('Interfaz real '+width+'px: fallo visible, reintento y configuración OAuth preservada')
    await context.close()
  }
  for (const width of [390,1440]) {
    const {context,page} = await setup({},true,width)
    await page.getByRole('heading',{name:'Panel de gestión',exact:true}).waitFor()
    if(width===390) {
      await page.getByRole('button',{name:'Abrir menú',exact:true}).click()
      await page.locator('#menu-movil').getByRole('button',{name:'Cerrar sesión',exact:true}).click()
    } else await page.getByRole('button',{name:'Salir',exact:true}).click()
    await finish(page)
    await page.waitForURL(base+'/')
    assert.equal((await state(page)).role,'visitante')
    checks.push('Navbar '+width+'px: espera cierre confirmado y navega a Inicio')
    await context.close()
  }
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({checks,errors,realRequests:false},null,2))
} finally { await browser.close() }
