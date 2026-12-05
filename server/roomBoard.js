import { pool } from './db.js'

/**
 * Loads one room's workshops, roles and public claimants.
 * Public names only: emails and phone numbers stay out of the board payload.
 */
export async function loadBoard(roomId) {
  const workshops = await pool.query(
    'select id, title from workshops where room_id = $1 order by id',
    [roomId],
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
    [roomId],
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

  return [...workshopsById.values()]
}
