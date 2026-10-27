export interface BatchResult {
  succeeded: string[]
  failed: string[]
}

/** Opera solo sobre la selección inicial, sin refrescar la lista entre elementos. */
export async function runBatch(ids: readonly string[], action: (id: string) => Promise<void>): Promise<BatchResult> {
  const result: BatchResult = { succeeded: [], failed: [] }
  for (const id of new Set(ids)) {
    try { await action(id); result.succeeded.push(id) }
    catch { result.failed.push(id) }
  }
  return result
}
