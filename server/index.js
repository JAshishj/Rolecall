import crypto from 'node:crypto'
import cors from 'cors'
import express from 'express'
import { claimSeat, releaseSeat } from './claims.js'
import { pool } from './db.js'

const app = express()
const port = Number(process.env.PORT) || 4000
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: origins }))
app.use(express.json())

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase()
}

async function roomByCode(code) {
  const result = await pool.query('select id, code, name from rooms where code = $1', [normalizeCode(code)])
  return result.rows[0] || null
}

async function memberFromRequest(req) {
  const token = req.get('x-member-token')
  if (!token) {
    return { error: { status: 401, message: 'Join the board first.' } }
  }

  const result = await pool.query('select id, name, room_id from members where token_hash = $1', [hashToken(token)])
  if (!result.rowCount) {
    return { error: { status: 401, message: 'Your session is no longer valid. Join again.' } }
  }

  return { member: result.rows[0] }
}

app.get('/health', (req, res) => {
  res.json({ ok: true })
})

app.get(
  '/api/rooms/:code',
  asyncRoute(async (req, res) => {
    const room = await roomByCode(req.params.code)
    if (!room) {
      return res.status(404).json({ error: 'Room not found. Check the code and try again.' })
    }

    const workshops = await pool.query(
      'select id, title from workshops where room_id = $1 order by id',
      [room.id],
    )

    const roles = await pool.query(
      `select r.id, r.workshop_id, r.name, r.capacity,
              m.id as claimant_id, m.name as claimant_name
         from roles r
         join workshops w on w.id = r.workshop_id
         left join claims c on c.role_id = r.id
         left join members m on m.id = c.member_id
        where w.room_id = $1
        order by r.id, m.id`,
      [room.id],
    )

    const rolesById = new Map()
    for (const row of roles.rows) {
      if (!rolesById.has(row.id)) {
        rolesById.set(row.id, {
          id: row.id,
          workshopId: row.workshop_id,
          name: row.name,
          capacity: row.capacity,
          claimants: [],
        })
      }
      if (row.claimant_id) {
        rolesById.get(row.id).claimants.push({ id: row.claimant_id, name: row.claimant_name })
      }
    }

    const workshopsById = new Map()
    for (const workshop of workshops.rows) {
      workshopsById.set(workshop.id, { id: workshop.id, title: workshop.title, roles: [] })
    }

    for (const role of rolesById.values()) {
      const workshop = workshopsById.get(role.workshopId)
      if (workshop) {
        workshop.roles.push({
          id: role.id,
          name: role.name,
          capacity: role.capacity,
          claimants: role.claimants,
        })
      }
    }

    res.json({
      code: room.code,
      name: room.name,
      workshops: [...workshopsById.values()],
    })
  }),
)

app.post(
  '/api/rooms/:code/join',
  asyncRoute(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    if (!name || name.length > 40) {
      return res.status(400).json({ error: 'Enter a name between 1 and 40 characters.' })
    }

    const room = await roomByCode(req.params.code)
    if (!room) {
      return res.status(404).json({ error: 'Room not found. Check the code and try again.' })
    }

    const token = crypto.randomBytes(32).toString('hex')
    const result = await pool.query(
      'insert into members (room_id, name, token_hash) values ($1, $2, $3) returning id',
      [room.id, name, hashToken(token)],
    )

    res.status(201).json({ memberId: result.rows[0].id, token })
  }),
)

app.post(
  '/api/roles/:id/claim',
  asyncRoute(async (req, res) => {
    const roleId = Number(req.params.id)
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return res.status(400).json({ error: 'Invalid role.' })
    }

    const { member, error } = await memberFromRequest(req)
    if (error) {
      return res.status(error.status).json({ error: error.message })
    }

    const result = await claimSeat({ roleId, memberId: member.id, roomId: member.room_id })
    if (result.status === 201) {
      return res.status(201).json({ ok: true })
    }
    return res.status(result.status).json({ error: result.error })
  }),
)

app.delete(
  '/api/roles/:id/claim',
  asyncRoute(async (req, res) => {
    const roleId = Number(req.params.id)
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return res.status(400).json({ error: 'Invalid role.' })
    }

    const { member, error } = await memberFromRequest(req)
    if (error) {
      return res.status(error.status).json({ error: error.message })
    }

    const result = await releaseSeat({ roleId, memberId: member.id, roomId: member.room_id })
    if (result.status !== 204) {
      return res.status(result.status).json({ error: result.error })
    }
    return res.status(204).end()
  }),
)

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' })
})

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Send valid JSON.' })
  }
  console.error(error)
  return res.status(500).json({ error: 'Something went wrong on the server.' })
})

app.listen(port, () => {
  console.log(`RoleCall API listening on http://localhost:${port}`)
})
