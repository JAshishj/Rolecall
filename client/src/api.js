const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }

  let response
  try {
    response = await fetch(`${BASE}${path}`, { ...options, headers })
  } catch {
    const error = new Error('Could not reach the server. Is the API running?')
    error.status = 0
    throw error
  }

  if (response.status === 204) {
    return null
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong.')
    error.status = response.status
    throw error
  }

  return data
}

export function getBoard(code) {
  return request(`/api/rooms/${encodeURIComponent(code)}`)
}

export function joinRoom(code, name) {
  return request(`/api/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export function claimRole(roleId, token) {
  return request(`/api/roles/${roleId}/claim`, {
    method: 'POST',
    headers: { 'x-member-token': token },
  })
}

export function releaseRole(roleId, token) {
  return request(`/api/roles/${roleId}/claim`, {
    method: 'DELETE',
    headers: { 'x-member-token': token },
  })
}
