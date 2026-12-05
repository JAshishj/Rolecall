const storageKey = (code) => `rolecall-admin:${code.toUpperCase()}`

export function readAdminToken(code) {
  try {
    return localStorage.getItem(storageKey(code)) || ''
  } catch {
    return ''
  }
}

export function saveAdminToken(code, token) {
  localStorage.setItem(storageKey(code), token)
}

export function clearAdminToken(code) {
  localStorage.removeItem(storageKey(code))
}
