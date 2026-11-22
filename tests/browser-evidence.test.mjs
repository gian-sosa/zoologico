import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { saveBrowserFailure } from '../scripts/browser-evidence.mjs'

test('CI: conserva evidencia aunque falle la captura de pantalla', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'zoo-evidence-'))
  const page = {
    url: () => 'http://localhost/administracion/panel',
    screenshot: async () => { throw new Error('captura no disponible') },
    locator: () => ({ ariaSnapshot: async () => '- button "Reintentar carga"' }),
  }
  const browser = { contexts: () => [{
    pages: () => [page],
    tracing: { stop: async ({ path }) => writeFile(path, 'trace fixture') },
  }] }
  try {
    const original = new Error('Falló la validación')
    await saveBrowserFailure(browser, directory, original, { checks: ['login'] })
    const report = JSON.parse(await readFile(join(directory, 'failure.json'), 'utf8'))
    assert.match(report.error, /Falló la validación/)
    assert.deepEqual(report.checks, ['login'])
    assert.match(report.pages[0].captureErrors[0], /captura no disponible/)
    assert.match(await readFile(join(directory, 'failure-0-0.aria.txt'), 'utf8'), /Reintentar carga/)
    assert.equal(await readFile(join(directory, 'failure-0-trace.zip'), 'utf8'), 'trace fixture')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('CI: registra fallos previos al lanzamiento del navegador', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'zoo-evidence-'))
  try {
    await saveBrowserFailure(undefined, directory, new Error('No se pudo iniciar Chromium'))
    const report = JSON.parse(await readFile(join(directory, 'failure.json'), 'utf8'))
    assert.match(report.error, /Chromium/)
    assert.deepEqual(report.pages, [])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('CI: sin directorio de evidencia no consulta el navegador', async () => {
  await saveBrowserFailure({ contexts: () => assert.fail('No debe consultar contextos') }, undefined, new Error('fixture'))
})
