import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '..')
const modulesRoot = resolve(root, 'src/modules')
const names = ['catalog', 'team', 'documents', 'claims', 'tariffs', 'auth', 'staff']

async function files(path) {
  const entries = await readdir(path, { withFileTypes: true })
  return (await Promise.all(entries.map(e => e.isDirectory() ? files(resolve(path, e.name)) : [resolve(path, e.name)]))).flat()
}

test('frontend: cada funcionalidad tiene vistas propias sin exigir cuatro capas vacías', async () => {
  for (const name of names) {
    const views = await files(resolve(modulesRoot, name, 'presentation'))
    assert.ok(views.some(file => file.endsWith('.tsx')), name + ': faltan vistas')
  }
})

test('frontend: presentación no importa infraestructura y dominio no conoce React ni servicios remotos', async () => {
  for (const file of (await files(modulesRoot)).filter(f => /\.(?:ts|tsx)$/.test(f))) {
    const source = await readFile(file, 'utf8')
    const relative = file.slice(modulesRoot.length + 1).replaceAll('\\', '/')
    const layer = relative.split('/')[1]
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    const specs = []
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) specs.push(node.moduleSpecifier.text)
      ts.forEachChild(node, visit)
    }
    visit(ast)
    if (layer === 'presentation') {
      for (const spec of specs) assert.ok(!spec.includes('/infrastructure/'), relative + ': ' + spec)
      if (/^(staff|team)\//.test(relative)) {
        assert.ok(!specs.some(s => s.endsWith('/shared/supabase') || s.endsWith('/shared/supabase.ts')), relative)
        assert.doesNotMatch(source, /\bfetch\s*\(/, relative)
      }
    }
    if (layer === 'domain') {
      assert.ok(!specs.some(s => s === 'react' || s === '@supabase/supabase-js'), relative)
      assert.doesNotMatch(source, /\bfetch\s*\(|\bprocess\.env|SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY/, relative)
    }
    if (layer === 'application') assert.ok(!specs.some(s => s.startsWith('../../../server/') || s.startsWith('../../../../server/')), relative)
  }
})

test('frontend: las rutas principales cargan vistas modulares sin cambiar las URL públicas', async () => {
  const router = await readFile(resolve(root, 'src/app/router.tsx'), 'utf8')
  const paths = ['AnimalPage', 'MapaPage', 'TicketsPage', 'NosotrosPage', 'MesaDePartesPage', 'ClaimsPage', 'AdminLoginPage']
  for (const name of paths) assert.match(router, new RegExp('modules/[^\\x27]+/presentation/' + name))
  for (const url of ['fauna/:slug', 'explorar', 'entradas', 'nosotros', 'mesadepartes', 'libro-de-reclamaciones', 'administracion/panel']) assert.ok(router.includes(url), url)
})

test('frontend: el backend conserva su única entrada y los contratos de despliegue', async () => {
  assert.deepEqual(await readdir(resolve(root, 'api')), ['index.mjs'])
  const vercel = JSON.parse(await readFile(resolve(root, 'vercel.json'), 'utf8'))
  for (const name of ['fauna', 'fauna-media', 'documents', 'claims', 'tariffs']) {
    assert.deepEqual(vercel.rewrites.find(x => x.source === '/api/' + name), { source: '/api/' + name, destination: '/api/index?__route=' + name })
  }
})
