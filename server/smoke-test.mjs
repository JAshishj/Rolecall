/**
 * End-to-end smoke test for the RoleCall API.
 *
 * Usage:
 *   npm start            # in another terminal
 *   npm run smoke
 *
 * Run it against a local/demo database. It joins two throwaway members,
 * exercises the single Explainer seat, and releases every claim it makes.
 */
const BASE = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '')
const ROOM = 'DEMO-1234'

let passed = 0
let failed = 0

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1
    console.log(`PASS  ${label}`)
  } else {
    failed += 1
    console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

async function api(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  })
  let body = null
  if (response.status !== 204) {
    body = await response.json().catch(() => null)
  }
  return { status: response.status, body }
}

async function getBoard() {
  const response = await api(`/api/rooms/${ROOM}`)
  if (response.status !== 200) {
    throw new Error(`GET board failed with ${response.status}: ${JSON.stringify(response.body)}`)
  }
  return response.body
}

function findRole(board, name) {
  for (const workshop of board.workshops) {
    const role = workshop.roles.find((item) => item.name === name)
    if (role) {
      return role
    }
  }
  return null
}

async function join(name, roomCode = ROOM) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '.')
  const response = await api(`/api/rooms/${roomCode}/join`, {
    method: 'POST',
    body: JSON.stringify({
      name,
      email: `${slug}.${Date.now().toString(36)}@example.com`,
      phone: '+91 98765 43210',
    }),
  })
  if (response.status !== 201) {
    throw new Error(`join failed with ${response.status}: ${JSON.stringify(response.body)}`)
  }
  return { ...response.body, name }
}

async function claim(roleId, token) {
  return api(`/api/roles/${roleId}/claim`, { method: 'POST', headers: { 'x-member-token': token } })
}

async function release(roleId, token) {
  return api(`/api/roles/${roleId}/claim`, { method: 'DELETE', headers: { 'x-member-token': token } })
}

const suffix = Date.now().toString(36).slice(-5)

async function main() {
  console.log(`RoleCall smoke test against ${BASE}\n`)

  const health = await api('/health')
  check('GET /health returns 200 {ok:true}', health.status === 200 && health.body?.ok === true)

  const board = await getBoard()
  check('GET demo board returns the seeded room name', board.name === 'ISTE Winter Workshops', board.name)
  check('Demo board has a workshop', board.workshops.length >= 1)

  const explainer = findRole(board, 'Explainer')
  const ppt = findRole(board, 'PPT Creator')
  const volunteer = findRole(board, 'Volunteer')
  check('Explainer role exists with capacity 1', explainer?.capacity === 1)
  check('PPT Creator exists with capacity 2', ppt?.capacity === 2)
  check('Volunteer exists with capacity 3', volunteer?.capacity === 3)

  const [asha, ben] = await Promise.all([join(`Asha ${suffix}`), join(`Ben ${suffix}`)])
  check('Join returns a member id', Number.isInteger(asha.memberId))
  check('Join returns a 64-char token', /^[0-9a-f]{64}$/.test(asha.token || ''))

  const badName = await api(`/api/rooms/${ROOM}/join`, {
    method: 'POST',
    body: JSON.stringify({
      name: '   ',
      email: 'blank@example.com',
      phone: '+91 98765 43210',
    }),
  })
  check('Blank name is rejected with 400', badName.status === 400)

  const badEmail = await api(`/api/rooms/${ROOM}/join`, {
    method: 'POST',
    body: JSON.stringify({ name: 'No Email', email: 'not-an-email', phone: '+91 98765 43210' }),
  })
  check('An invalid email is rejected with 400', badEmail.status === 400)

  const badPhone = await api(`/api/rooms/${ROOM}/join`, {
    method: 'POST',
    body: JSON.stringify({ name: 'No Phone', email: 'phone@example.com', phone: '12' }),
  })
  check('An invalid phone is rejected with 400', badPhone.status === 400)

  const missingRoom = await api('/api/rooms/NOPE-0000')
  check('Unknown room returns 404', missingRoom.status === 404)

  const noToken = await claim(explainer.id, '')
  check('Claim without a token returns 401', noToken.status === 401)

  await release(explainer.id, asha.token)
  await release(explainer.id, ben.token)

  const firstClaim = await claim(explainer.id, asha.token)
  check('Asha can claim the open Explainer seat', firstClaim.status === 201, String(firstClaim.status))

  const duplicate = await claim(explainer.id, asha.token)
  check('Re-claiming the same seat returns 409', duplicate.status === 409, String(duplicate.status))

  const secondClaim = await claim(explainer.id, ben.token)
  check('A full role rejects a second claimant with 409', secondClaim.status === 409, String(secondClaim.status))
  check('Full-role message says the seat just filled', secondClaim.body?.error === 'This role just filled', secondClaim.body?.error)

  let latest = await getBoard()
  let latestExplainer = findRole(latest, 'Explainer')
  check('Board lists Asha as the Explainer', latestExplainer.claimants.some((person) => person.id === asha.memberId))

  const foreignRelease = await release(explainer.id, ben.token)
  check('Releasing someone else’s seat is a harmless 204', foreignRelease.status === 204)

  latest = await getBoard()
  latestExplainer = findRole(latest, 'Explainer')
  check(
    'A different member cannot remove Asha’s claim',
    latestExplainer.claimants.some((person) => person.id === asha.memberId),
  )

  const ownRelease = await release(explainer.id, asha.token)
  check('Asha can release her own seat', ownRelease.status === 204)

  latest = await getBoard()
  latestExplainer = findRole(latest, 'Explainer')
  check(
    'Released seat shows no claimant',
    latestExplainer.claimants.length === 0,
    JSON.stringify(latestExplainer.claimants),
  )

  // Race for the last seat. Start only when the role is empty.
  const [raceAsha, raceBen] = await Promise.all([
    claim(explainer.id, asha.token),
    claim(explainer.id, ben.token),
  ])
  const raceStatuses = [raceAsha.status, raceBen.status].sort((a, b) => a - b)
  check(
    'Simultaneous claims on the last seat: one wins, one gets 409',
    raceStatuses[0] === 201 && raceStatuses[1] === 409,
    JSON.stringify(raceStatuses),
  )

  latest = await getBoard()
  latestExplainer = findRole(latest, 'Explainer')
  check(
    'Database stores exactly one claim after the race',
    latestExplainer.claimants.length === 1,
    JSON.stringify(latestExplainer.claimants),
  )

  await release(explainer.id, asha.token)
  await release(explainer.id, ben.token)

  const badToken = await claim(explainer.id, 'f'.repeat(64))
  check('An invalid token returns 401', badToken.status === 401)

  const missingRole = await claim(999999, asha.token)
  check('An unknown role returns 404', missingRole.status === 404)

  latest = await getBoard()
  latestExplainer = findRole(latest, 'Explainer')
  check('Cleanup leaves the Explainer seat open again', latestExplainer.claimants.length === 0)

  // Room creation and the admin dashboard.
  const createdRoom = await api('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ name: `Smoke Room ${suffix}` }),
  })
  check(
    'POST /api/rooms creates a room and returns an admin token',
    createdRoom.status === 201 &&
      /^ROOM-[0-9A-F]{6}$/.test(createdRoom.body?.room?.code || '') &&
      /^[0-9a-f]{64}$/.test(createdRoom.body?.adminToken || ''),
    JSON.stringify(createdRoom.body),
  )

  const newCode = createdRoom.body.room.code
  const adminKey = createdRoom.body.adminToken

  const demoAdmin = await api(`/api/admin/rooms/${ROOM}`, {
    headers: { 'x-admin-token': 'demo-admin-key-2026' },
  })
  check('The seeded demo room accepts its documented admin key', demoAdmin.status === 200)

  const noAdmin = await api(`/api/admin/rooms/${newCode}`)
  check('The admin dashboard requires a key', noAdmin.status === 401)

  const wrongAdmin = await api(`/api/admin/rooms/${newCode}`, {
    headers: { 'x-admin-token': 'wrong-key' },
  })
  check('A wrong admin key is rejected with 401', wrongAdmin.status === 401)

  const newWorkshop = await api(`/api/admin/rooms/${newCode}/workshops`, {
    method: 'POST',
    headers: { 'x-admin-token': adminKey },
    body: JSON.stringify({ title: 'Smoke Workshop' }),
  })
  check(
    'The admin can create a workshop',
    newWorkshop.status === 201 && newWorkshop.body?.workshop?.title === 'Smoke Workshop',
  )

  const newWorkshopId = newWorkshop.body.workshop.id
  const newRole = await api(`/api/admin/rooms/${newCode}/workshops/${newWorkshopId}/roles`, {
    method: 'POST',
    headers: { 'x-admin-token': adminKey },
    body: JSON.stringify({ name: 'Demo Lead', capacity: 2 }),
  })
  check(
    'The admin can add a role with seats',
    newRole.status === 201 && newRole.body?.role?.capacity === 2,
  )

  const newRoleId = newRole.body.role.id
  const publicNewRoom = await api(`/api/rooms/${newCode}`)
  const publicNewRole = findRole(publicNewRoom.body, 'Demo Lead')
  check(
    'A created room appears on the public board',
    publicNewRoom.status === 200 && publicNewRole?.capacity === 2,
  )
  check(
    'The public board does not expose email or phone',
    !JSON.stringify(publicNewRoom.body).includes('@example.com') &&
      !JSON.stringify(publicNewRoom.body).includes('98765'),
  )

  const carol = await join('Carol', newCode)
  const newClaim = await claim(newRoleId, carol.token)
  check('A member can claim a role in a created room', newClaim.status === 201, String(newClaim.status))

  const adminView = await api(`/api/admin/rooms/${newCode}`, {
    headers: { 'x-admin-token': adminKey },
  })
  const carolRecord = adminView.body?.members?.find((person) => person.name === 'Carol')
  check(
    'The admin sees member email and phone',
    adminView.status === 200 &&
      carolRecord?.email?.includes('@example.com') &&
      carolRecord?.phone?.includes('98765'),
    JSON.stringify(carolRecord),
  )
  check(
    'The admin sees which role each member holds',
    carolRecord?.roles?.some((role) => role.name === 'Demo Lead'),
  )

  const blockedRoleDelete = await api(
    `/api/admin/rooms/${newCode}/workshops/${newWorkshopId}/roles/${newRoleId}`,
    { method: 'DELETE', headers: { 'x-admin-token': adminKey } },
  )
  check('A role with a claim cannot be deleted', blockedRoleDelete.status === 409)

  await release(newRoleId, carol.token)
  const roleDelete = await api(
    `/api/admin/rooms/${newCode}/workshops/${newWorkshopId}/roles/${newRoleId}`,
    { method: 'DELETE', headers: { 'x-admin-token': adminKey } },
  )
  check('A released role can be deleted', roleDelete.status === 204)

  const workshopDelete = await api(`/api/admin/rooms/${newCode}/workshops/${newWorkshopId}`, {
    method: 'DELETE',
    headers: { 'x-admin-token': adminKey },
  })
  check('An empty workshop can be deleted', workshopDelete.status === 204)

  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) {
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error('\nSmoke test crashed:', error.message)
  process.exitCode = 1
})
