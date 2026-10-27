import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

/** Carga servicios de navegador con dependencias simuladas, sin conectar a Supabase. */
export async function importTs(url, overrides = {}) {
  const require = createRequire(url)
  const { outputText } = ts.transpileModule(await readFile(url, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
  const source = outputText.replace(/(\bfrom\s*|\bimport\s*)(['"])([^'"]+)\2/g, (_, prefix, quote, specifier) => {
    const target = overrides[specifier] ?? (specifier.startsWith('.') ? new URL(/\.[a-z]+$/.test(specifier) ? specifier : `${specifier}.ts`, url).href : pathToFileURL(require.resolve(specifier)).href)
    return `${prefix}${quote}${target}${quote}`
  })
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
}
