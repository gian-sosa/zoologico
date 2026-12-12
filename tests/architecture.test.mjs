import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access, readdir, readFile } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '..')
async function walk(path) {
  const entries = await readdir(path, { withFileTypes: true })
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? walk(resolve(path, entry.name)) : resolve(path, entry.name)))).flat()
}
const allFiles = (await Promise.all(['server', 'shared', 'src', 'api'].map(dir => walk(resolve(root, dir))))).flat()
const files = allFiles.filter(path => /\.(mjs|tsx?|json)$/.test(path) && !/\.(test\.mjs|d\.mts)$/.test(path))
const sources = new Map(await Promise.all(files.map(async path => [path, await readFile(path, 'utf8')])))
const name = path => relative(root, path).replaceAll('\\', '/')
const imports = (source, runtimeOnly = false) => {
  const result = []
  const ast = ts.createSourceFile('source.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  function visit(node) {
    if (runtimeOnly && ((ts.isImportDeclaration(node) && node.importClause?.isTypeOnly) || (ts.isExportDeclaration(node) && node.isTypeOnly))) return
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) result.push(node.moduleSpecifier.text)
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(ast) === 'require') && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) result.push(node.arguments[0].text)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return result
}
const graph = new Map()
const runtimeGraph = new Map()
for (const [path, source] of sources) {
  if (path.endsWith('.json')) {
    JSON.parse(source)
    graph.set(path, [])
    runtimeGraph.set(path, [])
    continue
  }
  const edges = []
  const runtimeEdges = []
  const runtimeImports = new Set(imports(source, true))
  for (const specifier of imports(source)) {
    if (!specifier.startsWith('.')) continue
    const target = resolve(dirname(path), specifier)
    if (/\.(css|svg|png|webp)$/.test(target)) { assert.ok(allFiles.includes(target), target); continue }
    const candidates = [target, ...['.ts', '.tsx', '.mjs'].map(ext => target + ext), ...['index.ts', 'index.tsx', 'index.mjs'].map(file => resolve(target, file))]
    const match = candidates.find(candidate => sources.has(candidate))
    assert.ok(match, `Importación local no resuelta: ${name(path)} -> ${specifier}`)
    edges.push(match)
    if (runtimeImports.has(specifier)) runtimeEdges.push(match)
  }
  graph.set(path, edges)
  runtimeGraph.set(path, runtimeEdges)
}

test('arquitectura: dominio puro, aplicación sin adaptadores y presentación sin persistencia', () => {
  for (const [path, source] of sources) {
    const file = name(path)
    if (!file.startsWith('server/modules/')) continue
    const layer = file.split('/')[3]
    if (file.endsWith('/index.mjs') && file.split('/').length === 4) {
      assert.doesNotMatch(source, /\bdb\.(from|rpc|storage|auth)\b|\b(req|res)\./, `La composición no debe contener controladores ni consultas: ${file}`)
    }
    for (const target of graph.get(path)) {
      const destination = name(target)
      if (layer === 'domain') assert.ok(destination.includes('/domain/') || destination.startsWith('shared/'), `${file} -> ${destination}`)
      if (layer === 'application') assert.ok(!/\/(infrastructure|presentation)\//.test(destination) && !/^server\/core\/(database|auth|http)\//.test(destination), `${file} -> ${destination}`)
      if (layer === 'presentation') assert.ok(!destination.includes('/infrastructure/'), `${file} -> ${destination}`)
      if (layer === 'infrastructure') assert.ok(!destination.includes('/presentation/'), `${file} -> ${destination}`)
    }
    if (['domain', 'application', 'presentation'].includes(layer)) {
      assert.ok(!imports(source).some(value => value === '@supabase/supabase-js'), file)
      assert.doesNotMatch(source, /\bdb\.(from|rpc|storage|auth)\b/, file)
    }
    if (layer === 'application') assert.doesNotMatch(source, /failure\(\d|\b(req|res)\./, file)
    if (layer === 'domain') {
      assert.doesNotMatch(source, /process\.env|\bfetch\s*\(|\b(req|res)\./, file)
      assert.ok(imports(source).every(value => value.startsWith('.')), file)
    }
  }
  for (const [path, source] of sources) if (name(path).startsWith('shared/')) {
    assert.ok(imports(source).every(value => value.startsWith('.')), name(path))
    assert.ok(graph.get(path).every(target => name(target).startsWith('shared/')), name(path))
    assert.doesNotMatch(source, /process\.env|\bfetch\s*\(/, name(path))
  }
})

test('arquitectura: módulos solo cruzan interfaces públicas y core no depende de módulos', () => {
  for (const [path, edges] of graph) {
    const file = name(path)
    const module = file.match(/^server\/modules\/([^/]+)\//)?.[1]
    for (const target of edges) {
      const destination = name(target)
      const other = destination.match(/^server\/modules\/([^/]+)\//)?.[1]
      if (module && other && module !== other) assert.equal(destination, `server/modules/${other}/index.mjs`)
      if (file.startsWith('server/app/') && other) assert.equal(destination, `server/modules/${other}/index.mjs`)
      if (file.startsWith('server/core/')) assert.ok(!other && !destination.startsWith('server/app/'), `${file} -> ${destination}`)
    }
  }
})

test('arquitectura: grafo de dependencias de ejecución sin ciclos', () => {
  const done = new Set(), active = new Set()
  function visit(path, chain = []) {
    assert.ok(!active.has(path), `Ciclo: ${[...chain, path].map(name).join(' -> ')}`)
    if (done.has(path)) return
    active.add(path)
    for (const target of runtimeGraph.get(path)) visit(target, [...chain, path])
    active.delete(path)
    done.add(path)
  }
  for (const path of graph.keys()) visit(path)
})

test('arquitectura: navegador sin dependencias de servidor ni credenciales privadas', () => {
  for (const [path, source] of sources) if (name(path).startsWith('src/')) {
    assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|process\.env/, name(path))
    for (const target of graph.get(path)) assert.ok(!/^(server|api)\//.test(name(target)), `${name(path)} -> ${name(target)}`)
  }
  const store = sources.get(resolve(root, 'src/features/tickets/prices.store.ts'))
  assert.doesNotMatch(store, /\.(upsert|insert|update|delete)\(/)
})

test('arquitectura: una sola función desplegable y composición compartida con Vite', async () => {
  assert.deepEqual((await readdir(resolve(root, 'api'))).sort(), ['index.mjs'])
  assert.match(sources.get(resolve(root, 'api/index.mjs')), /server\/app\/bootstrap\.mjs/)
  assert.match(sources.get(resolve(root, 'server/vite-api.mjs')), /app\/bootstrap\.mjs/)
})

test('SDD: cada RF activo enlaza implementación y verificación existentes', async () => {
  const path = resolve(root, 'docs/01-analisis-de-sistema/03-requisitos-funcionales.md')
  const spec = await readFile(path, 'utf8')
  const active = spec.split('## Requisitos activos')[1].split('## Requisitos retirados')[0]
  const ids = [...active.matchAll(/^\| (RF\d{2}) \|/gm)].map(match => match[1])
  assert.ok(ids.length > 0, 'Falta la especificación de requisitos activos')
  assert.equal(new Set(ids).size, ids.length, 'Los IDs activos no se pueden repetir')
  const rows = spec.split('\n').filter(line => /^\| RF\d{2} \| \[/.test(line))
  assert.deepEqual(rows.map(row => row.match(/^\| (RF\d{2})/)[1]).sort(), [...ids].sort(),
    'Cada RF activo debe tener exactamente una fila de trazabilidad')
  for (const row of rows) {
    const id = row.match(/^\| (RF\d{2})/)[1]
    const links = [...row.matchAll(/\]\(([^)]+)\)/g)].map(match => match[1])
    assert.equal(links.length, 2, `${id}: enlazar un archivo de implementación y uno de verificación`)
    const [implementation, verification] = await Promise.all(links.map(link => readFile(resolve(dirname(path), link), 'utf8')))
    assert.ok(implementation.trim(), `${id}: implementación vacía`)
    const marker = row.match(/\| `([^`]+)` \|/)?.[1]
    assert.ok(marker && verification.includes(marker), `${id}: la prueba/aserción documentada no existe`)
  }
})

test('documentación: los enlaces relativos apuntan a archivos existentes', async () => {
  const documents = [
    resolve(root, 'README.md'),
    resolve(root, 'BD.md'),
    ...(await walk(resolve(root, 'docs'))).filter(path => path.endsWith('.md')),
  ]
  for (const path of documents) {
    const text = await readFile(path, 'utf8')
    for (const [, link] of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(link)) continue
      const file = decodeURIComponent(link.split('#')[0])
      if (file) await assert.doesNotReject(access(resolve(dirname(path), file)), `${name(path)}: ${link}`)
    }
  }
})
