import { pool } from "../config/db.js";
import {
  hashToken,
  newRoomCode,
  normalizeCode,
  randomToken,
} from "../config/security.js";

async function roomByCode(code) {
  const result = await pool.query(
    "select id, code, name from rooms where code = $1",
    [normalizeCode(code)],
  );
  return result.rows[0] || null;
}

/**
 * Loads one room's workshops, roles and public claimants.
 * Public names only: emails and phone numbers stay out of the board payload.
 */
export async function loadBoard(roomId) {
  const workshops = await pool.query(
    "select id, title from workshops where room_id = $1 order by id",
    [roomId],
  );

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
  );

  const rolesById = new Map();
  for (const row of roles.rows) {
    if (!rolesById.has(row.id)) {
      rolesById.set(row.id, {
        id: row.id,
        workshopId: row.workshop_id,
        name: row.name,
        capacity: row.capacity,
        claimants: [],
      });
    }
    if (row.claimant_id) {
      rolesById
        .get(row.id)
        .claimants.push({ id: row.claimant_id, name: row.claimant_name });
    }
  }

  const workshopsById = new Map();
  for (const workshop of workshops.rows) {
    workshopsById.set(workshop.id, {
      id: workshop.id,
      title: workshop.title,
      roles: [],
    });
  }

  for (const role of rolesById.values()) {
    const workshop = workshopsById.get(role.workshopId);
    if (workshop) {
      workshop.roles.push({
        id: role.id,
        name: role.name,
        capacity: role.capacity,
        claimants: role.claimants,
      });
    }
  }

  return [...workshopsById.values()];
}

export async function createRoom(req, res) {
  const name = req.roomName;
  const adminToken = randomToken();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = newRoomCode();
    try {
      const result = await pool.query(
        "insert into rooms (code, name, admin_token_hash) values ($1, $2, $3) returning id, code, name",
        [code, name, hashToken(adminToken)],
      );
      return res.status(201).json({ room: result.rows[0], adminToken });
    } catch (error) {
      if (error.code !== "23505") {
        throw error;
      }
    }
  }

  return res
    .status(500)
    .json({ error: "Could not generate a room code. Try again." });
}

export async function getRoom(req, res) {
  const room = await roomByCode(req.params.code);
  if (!room) {
    return res
      .status(404)
      .json({ error: "Room not found. Check the code and try again." });
  }

  const workshops = await loadBoard(room.id);
  return res.json({ code: room.code, name: room.name, workshops });
}

export async function joinRoom(req, res) {
  const { name, email, phone } = req.joinDetails;

  const room = await roomByCode(req.params.code);
  if (!room) {
    return res
      .status(404)
      .json({ error: "Room not found. Check the code and try again." });
  }

  const token = randomToken();
  const result = await pool.query(
    "insert into members (room_id, name, email, phone, token_hash) values ($1, $2, $3, $4, $5) returning id",
    [room.id, name, email, phone, hashToken(token)],
  );

  return res.status(201).json({ memberId: result.rows[0].id, token });
}
