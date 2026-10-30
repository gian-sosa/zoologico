const statuses = { invalid: 400, unauthenticated: 401, forbidden: 403, missing: 404, conflict: 409, too_large: 413, unsupported: 415, quota: 429 }
export const failureStatus = error => statuses[error.kind] ?? 500
