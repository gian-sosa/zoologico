import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Se llama antes de cerrar el navegador y nunca sustituye el error original. */
export async function saveBrowserFailure(browser, directory, error, details = {}) {
  if (!directory) return
  try {
    await mkdir(directory, { recursive: true })
    const report = { ...details, error: error.stack ?? String(error), pages: [] }
    for (const [contextIndex, context] of (browser?.contexts() ?? []).entries()) {
      for (const [pageIndex, page] of context.pages().entries()) {
        const name = `failure-${contextIndex}-${pageIndex}`
        const entry = { url: page.url(), artifacts: name }
        const results = await Promise.allSettled([
          page.screenshot({ path: join(directory, `${name}.png`), fullPage: true, timeout: 5000 }),
          page.locator('body').ariaSnapshot({ timeout: 5000 })
            .then(snapshot => writeFile(join(directory, `${name}.aria.txt`), snapshot)),
        ])
        entry.captureErrors = results.filter(result => result.status === 'rejected').map(result => String(result.reason))
        report.pages.push(entry)
      }
      // Cada fixture activa tracing cuando hay un directorio de evidencia.
      await context.tracing.stop({ path: join(directory, `failure-${contextIndex}-trace.zip`) })
        .catch(cause => { report.pages.push({ traceError: String(cause) }) })
    }
    await writeFile(join(directory, 'failure.json'), JSON.stringify(report, null, 2))
  } catch (cause) {
    console.error('No se pudo guardar toda la evidencia del fallo:', cause.message)
  }
}
