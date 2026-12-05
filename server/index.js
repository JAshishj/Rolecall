import cors from 'cors'
import express from 'express'
import { adminRouter } from './admin.js'
import { hashToken, newRoomCode, normalizeCode, randomToken } from './auth.js'
import { claimSeat, releaseSeat } from './claims.js'
import { pool } from './db.js'
import { loadBoard } from './roomBoard.js'

const app = express()
const port = Number(process.env.PORT) || 4000
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

app.use(cors({ origin: origins }))
app.use(express.json())
app.use('/api/admin/rooms/:code', adminRouter)

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

function validPhone(phone) {
  const digits = phone.replace(/\D/g, '')
  return /^[+()\d\s-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15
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

  const result = await pool.query('select id, name, room_id from members where token_hash = $1', [
    hashToken(token),
  ])
  if (!result.rowCount) {
    return { error: { status: 401, message: 'Your session is no longer valid. Join again.' } }
  }

  return { member: result.rows[0] }
}

app.get('/health', (req, res) => {
  res.json({ ok: true })
})

app.post(
  '/api/rooms',
  asyncRoute(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    if (!name || name.length > 80) {
      return res.status(400).json({ error: 'Room name must be 1–80 characters.' })
    }

    const adminToken = randomToken()

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = newRoomCode()
      try {
        const result = await pool.query(
          'insert into rooms (code, name, admin_token_hash) values ($1, $2, $3) returning id, code, name',
          [code, name, hashToken(adminToken)],
        )
        return res.status(201).json({ room: result.rows[0], adminToken })
      } catch (error) {
        if (error.code !== '23505') {
          throw error
        }
      }
    }

    return res.status(500).json({ error: 'Could not generate a room code. Try again.' })
  }),
)

app.get(
  '/api/rooms/:code',
  asyncRoute(async (req, res) => {
    const room = await roomByCode(req.params.code)
    if (!room) {
      return res.status(404).json({ error: 'Room not found. Check the code and try again.' })
    }

    const workshops = await loadBoard(room.id)
    res.json({ code: room.code, name: room.name, workshops })
  }),
)

app.post(
  '/api/rooms/:code/join',
  asyncRoute(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : ''

    if (!name || name.length > 40) {
      return res.status(400).json({ error: 'Enter a name between 1 and 40 characters.' })
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 120) {
      return res.status(400).json({ error: 'Enter a valid email address.' })
    }
    if (!validPhone(phone) || phone.length > 25) {
      return res.status(400).json({ error: 'Enter a valid phone number with 7–15 digits.' })
    }

    const room = await roomByCode(req.params.code)
    if (!room) {
      return res.status(404).json({ error: 'Room not found. Check the code and try again.' })
    }

    const token = randomToken()
    const result = await pool.query(
      'insert into members (room_id, name, email, phone, token_hash) values ($1, $2, $3, $4, $5) returning id',
      [room.id, name, email, phone, hashToken(token)],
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
