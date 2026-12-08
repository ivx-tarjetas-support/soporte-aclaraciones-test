/** Poll interval for client SessionView to pick up agent button pushes. */
export const STORAGE_POLL_MS = 1000

export const PAYLOADS_KEY = 'cc_session_payloads'
export const LINKS_KEY = 'cc_links'

export function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
