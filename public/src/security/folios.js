function randomDigits(length) {
  const max = 10 ** length
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % max
  return String(value).padStart(length, '0')
}

/** Short human-readable folio (non-sequential globally). */
export function createFolioId(length = 6) {
  const size = Math.min(8, Math.max(6, length))
  return randomDigits(size)
}

/** UUID resource id + short folio for UI. */
export function createSessionIds() {
  return {
    id: crypto.randomUUID(),
    folio: createFolioId(),
  }
}

/** Digits-only folio for client gate comparison. */
export function normalizeFolio(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export function foliosMatch(expected, input) {
  const a = normalizeFolio(expected)
  const b = normalizeFolio(input)
  return Boolean(a) && a === b
}

export function folioAccessStorageKey(sessionId) {
  return `cc_folio_ok_${sessionId}`
}
