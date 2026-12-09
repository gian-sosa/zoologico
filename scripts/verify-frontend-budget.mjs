import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const root = resolve(process.env.BUDGET_SOURCE_ROOT || '.')
const outDir = await mkdtemp(join(tmpdir(), 'totorilla-budget-'))
const adminKey = 'src/pages/AdminDashboardPage.tsx'
const homeKey = 'src/pages/HomePage.tsx'
const exploreKey = 'src/modules/catalog/presentation/MapaPage.tsx'
const loginKey = 'src/modules/auth/presentation/AdminLoginPage.tsx'
const animalKey = 'src/modules/catalog/presentation/AnimalPage.tsx'
const limits = { entryGzipBytes: 110 * 1024, homeJavascriptGzipBytes: 125 * 1024 }
try {
  await build({ root, envDir: false, logLevel: 'error', build: { outDir, emptyOutDir: true, manifest: true } })
  const manifest = JSON.parse(await readFile(join(outDir, '.vite', 'manifest.json'), 'utf8'))
  assert.equal(manifest['index.html']?.isEntry, true, 'No se encontró la entrada del sitio.')
  for (const route of [homeKey, animalKey, exploreKey, adminKey, loginKey]) {
    assert.equal(manifest[route]?.isDynamicEntry, true, `La ruta ya no tiene entrada diferida: ${route}`)
  }
  function closure(...roots) {
    const seen = new Set()
    function visit(key) {
      assert.ok(manifest[key], `Falta el fragmento ${key} en el manifiesto.`)
      if (seen.has(key)) return
      seen.add(key)
      for (const dependency of manifest[key].imports ?? []) visit(dependency)
    }
    for (const root of roots) visit(root)
    return seen
  }
  async function bytes(keys, css = false) {
    const files = [...new Set([...keys].flatMap(key => css ? manifest[key].css ?? [] : [manifest[key].file])
      .filter(file => file.endsWith(css ? '.css' : '.js')))]
    const entries = await Promise.all(files.map(async file => {
      const raw = await readFile(join(outDir, file))
      return { file, rawBytes: raw.length, gzipBytes: gzipSync(raw).length }
    }))
    return { files: entries, gzipBytes: entries.reduce((sum, entry) => sum + entry.gzipBytes, 0) }
  }
  const entry = closure('index.html')
  const home = closure('index.html', homeKey)
  const explore = closure('index.html', exploreKey)
  for (const route of [home, explore, closure('index.html', animalKey)]) {
    for (const privateRoute of [adminKey, loginKey]) assert.ok(!route.has(privateRoute),
      'Una navegación pública no debe incluir la raíz de una vista administrativa.')
  }
  const media = async () => {
    const files = await readdir(join(outDir, 'home'))
    const selected = ['Mapa_ilustrado.webp', ...files.filter(file => /webp$/.test(file)).map(file => 'home/' + file)]
    return Promise.all(selected.sort().map(async file => ({ file, bytes: (await stat(join(outDir, file))).size })))
  }
  assert.ok(!entry.has(animalKey), 'La ficha no debe descargarse como parte de la entrada inicial.')
  const report = {
    method: 'Vite de producción en carpeta temporal. Suma JS estático por fichero, gzip local, sin medir caché o red.',
    node: process.version,
    checkedAt: new Date().toISOString(),
    limits,
    initialEntry: await bytes(entry),
    home: await bytes(home),
    explore: await bytes(explore),
    css: { initial: await bytes(entry, true), home: await bytes(home, true), explore: await bytes(explore, true) },
    media: await media(),
    deferredRoutes: [homeKey, animalKey, exploreKey, adminKey, loginKey],
  }
  if (process.env.FRONTEND_BUDGET_JSON) await writeFile(process.env.FRONTEND_BUDGET_JSON, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
  assert.ok(report.initialEntry.gzipBytes <= limits.entryGzipBytes, 'La entrada supera el presupuesto de JavaScript.')
  assert.ok(report.home.gzipBytes <= limits.homeJavascriptGzipBytes, 'Inicio supera el presupuesto de JavaScript.')
} finally {
  await rm(outDir, { recursive: true, force: true })
}
