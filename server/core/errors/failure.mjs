export function failure(kind, message, extra = {}) {
  return Object.assign(new Error(message), { kind, isApplicationFailure: true, ...extra })
}
