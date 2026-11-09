import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Readable } from 'node:stream'
import { readBody } from '../server/core/http/body.mjs'

test('HTTP: mide bytes UTF-8, también cuando el adaptador entrega cadenas', async () => {
  assert.equal((await readBody(Readable.from(['á', 'b']), 3)).toString(), 'áb')
  await assert.rejects(readBody(Readable.from(['á', 'á']), 3), error => error.kind === 'too_large')
  await assert.rejects(readBody(Readable.from([Buffer.alloc(2), Buffer.alloc(2)]), 3), error => error.kind === 'too_large')
  assert.equal((await readBody(Readable.from([]), 3)).length, 0)
})
