import { basename } from 'node:path'
import { runBatch } from '../../src/shared/batch'

export const moduleUrl = import.meta.url
export const filename = basename('/fixture/nombre.webp')
export const batch = (ids: string[]) => runBatch(ids, async () => {})
