import express from 'express'
import { hashToken, normalizeCode, sameHash } from './auth.js'
import { pool } from './db.js'
import { loadBoard } from './roomBoard.js'

export const adminRouter = express.Router({ mergeParams: true })

const route = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

function positiveId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

adminRouter.use(
  route(async (req, res, next) => {
    const code = normalizeCode(req.params.code)
    const token = req.get('x-admin-token')

    if (!token) {
      return res.status(401).json({ error: 'Admin key missing.' })
    }

    const result = await pool.query(
      'select id, code, name, admin_token_hash from rooms where code = $1',
      [code],
    )

    if (!result.rowCount) {
      return res.status(404).json({ error: 'Room not found. Check the code and try again.' })
    }

    const room = result.rows[0]
    if (!room.admin_token_hash || !sameHash(room.admin_token_hash, hashToken(token))) {
      return res.status(401).json({ error: 'That admin key is not valid for this room.' })
    }

    req.adminRoom = room
    return next()
  }),
)

adminRouter.get(
  '/',
  route(async (req, res) => {
    const room = req.adminRoom
    const workshops = await loadBoard(room.id)

    const memberRows = await pool.query(
      `select m.id, m.name, m.email, m.phone,
              r.id as role_id, r.name as role_name, w.title as workshop_title
         from members m
         left join claims c on c.member_id = m.id
         left join roles r on r.id = c.role_id
         left join workshops w on w.id = r.workshop_id
        where m.room_id = $1
        order by m.id, r.id`,
      [room.id],
    )

    const membersById = new Map()
    for (const row of memberRows.rows) {
      if (!membersById.has(row.id)) {
        membersById.set(row.id, {
          id: row.id,
          name: row.name,
          email: row.email,
          phone: row.phone,
          roles: [],
        })
      }
      if (row.role_id) {
        membersById.get(row.id).roles.push({
          id: row.role_id,
          name: row.role_name,
          workshopTitle: row.workshop_title,
        })
      }
    }

    res.json({
      code: room.code,
      name: room.name,
      workshops,
      members: [...membersById.values()],
    })
  }),
)

adminRouter.post(
  '/workshops',
  route(async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
    if (!title || title.length > 80) {
      return res.status(400).json({ error: 'Workshop title must be 1–80 characters.' })
    }

    const result = await pool.query(
      'insert into workshops (room_id, title) values ($1, $2) returning id, title',
      [req.adminRoom.id, title],
    )

    res.status(201).json({ workshop: result.rows[0] })
  }),
)

adminRouter.post(
  '/workshops/:workshopId/roles',
  route(async (req, res) => {
    const workshopId = positiveId(req.params.workshopId)
    if (!workshopId) {
      return res.status(400).json({ error: 'Invalid workshop.' })
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const capacity = Number(req.body?.capacity)
    if (!name || name.length > 40) {
      return res.status(400).json({ error: 'Role name must be 1–40 characters.' })
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 99) {
      return res.status(400).json({ error: 'Seats must be a whole number from 1 to 99.' })
    }

    const workshop = await pool.query('select id from workshops where id = $1 and room_id = $2', [
      workshopId,
      req.adminRoom.id,
    ])
    if (!workshop.rowCount) {
      return res.status(404).json({ error: 'That workshop is not on this board.' })
    }

    const result = await pool.query(
      'insert into roles (workshop_id, name, capacity) values ($1, $2, $3) returning id, name, capacity',
      [workshopId, name, capacity],
    )

    res.status(201).json({ role: result.rows[0] })
  }),
)

adminRouter.delete(
  '/workshops/:workshopId/roles/:roleId',
  route(async (req, res) => {
    const workshopId = positiveId(req.params.workshopId)
    const roleId = positiveId(req.params.roleId)
    if (!workshopId || !roleId) {
      return res.status(400).json({ error: 'Invalid role.' })
    }

    const result = await deleteRole({ workshopId, roleId, roomId: req.adminRoom.id })
    if (result.status !== 204) {
      return res.status(result.status).json({ error: result.error })
    }
    return res.status(204).end()
  }),
)

adminRouter.delete(
  '/workshops/:workshopId',
  route(async (req, res) => {
    const workshopId = positiveId(req.params.workshopId)
    if (!workshopId) {
      return res.status(400).json({ error: 'Invalid workshop.' })
    }

    const result = await deleteWorkshop({ workshopId, roomId: req.adminRoom.id })
    if (result.status !== 204) {
      return res.status(result.status).json({ error: result.error })
    }
    return res.status(204).end()
  }),
)

async function deleteRole({ workshopId, roleId, roomId }) {
  const client = await pool.connect()
  try {
    await client.query('begin')

    const role = await client.query(
      `select r.id
         from roles r
         join workshops w on w.id = r.workshop_id
        where r.id = $1 and r.workshop_id = $2 and w.room_id = $3
        for update of r`,
      [roleId, workshopId, roomId],
    )

    if (!role.rowCount) {
      await client.query('rollback')
      return { status: 404, error: 'That role is not on this board.' }
    }

    const claims = await client.query(
      'select count(*)::int as filled from claims where role_id = $1',
      [roleId],
    )

    if (claims.rows[0].filled > 0) {
      await client.query('rollback')
      return { status: 409, error: 'Release the claims on this role before deleting it.' }
    }

    await client.query('delete from roles where id = $1', [roleId])
    await client.query('commit')
    return { status: 204 }
  } catch (error) {
    await client.query('rollback').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

async function deleteWorkshop({ workshopId, roomId }) {
  const client = await pool.connect()
  try {
    await client.query('begin')

    const workshop = await client.query(
      'select id from workshops where id = $1 and room_id = $2 for update',
      [workshopId, roomId],
    )

    if (!workshop.rowCount) {
      await client.query('rollback')
      return { status: 404, error: 'That workshop is not on this board.' }
    }

    // Lock the roles so a claim cannot slip in between the count and the delete.
    await client.query('select id from roles where workshop_id = $1 for update', [workshopId])

    const claims = await client.query(
      `select count(*)::int as filled
         from claims c
         join roles r on r.id = c.role_id
        where r.workshop_id = $1`,
      [workshopId],
    )

    if (claims.rows[0].filled > 0) {
      await client.query('rollback')
      return { status: 409, error: 'Release the claims in this workshop before deleting it.' }
    }

    await client.query('delete from workshops where id = $1', [workshopId])
    await client.query('commit')
    return { status: 204 }
  } catch (error) {
    await client.query('rollback').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
