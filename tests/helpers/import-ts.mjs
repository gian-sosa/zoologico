import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

/** Carga servicios de navegador con dependencias simuladas, sin conectar a Supabase. */
export async function importTs(url, overrides = {}) {
  const source = await readFile(url, 'utf8')
  const key = createHash('sha256').update(source).update(JSON.stringify(overrides)).digest('hex')
  const scopedUrl = new URL(url)
  scopedUrl.searchParams.set('test-import', key)
  const href = scopedUrl.href
  const { outputText } = ts.transpileModule(source, {
    fileName: fileURLToPath(url),
    compilerOptions: {
      module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
      inlineSourceMap: true, inlineSources: true,
    },
  })
  // Mantener una URL de archivo y su mapa: c8 no atribuye las URLs data: al TS original.
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL !== href) return nextResolve(specifier, context)
      const target = overrides[specifier] ?? (specifier.startsWith('.')
        ? new URL(/\.[a-z]+$/.test(specifier) ? specifier : `${specifier}.ts`, url).href
        : specifier)
      return nextResolve(target, context)
    },
    load(specifier, context, nextLoad) {
      if (specifier !== href) return nextLoad(specifier, context)
      return { format: 'module', source: outputText, shortCircuit: true }
    },
  })
  try {
    return await import(href)
  } finally {
    hooks.deregister()
  }
}
