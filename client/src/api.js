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

export function createRoom(name) {
  return request('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export function joinRoom(code, member) {
  return request(`/api/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    body: JSON.stringify(member),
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

function adminRequest(code, token, path, options = {}) {
  return request(`/api/admin/rooms/${encodeURIComponent(code)}${path}`, {
    ...options,
    headers: { 'x-admin-token': token, ...(options.headers || {}) },
  })
}

export function getAdminRoom(code, token) {
  return adminRequest(code, token, '')
}

export function createWorkshop(code, token, title) {
  return adminRequest(code, token, '/workshops', {
    method: 'POST',
    body: JSON.stringify({ title }),
  })
}

export function addRole(code, token, workshopId, role) {
  return adminRequest(code, token, `/workshops/${workshopId}/roles`, {
    method: 'POST',
    body: JSON.stringify(role),
  })
}

export function deleteRole(code, token, workshopId, roleId) {
  return adminRequest(code, token, `/workshops/${workshopId}/roles/${roleId}`, {
    method: 'DELETE',
  })
}

export function deleteWorkshop(code, token, workshopId) {
  return adminRequest(code, token, `/workshops/${workshopId}`, {
    method: 'DELETE',
  })
}
