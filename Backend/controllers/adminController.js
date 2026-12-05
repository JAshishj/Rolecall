import { pool } from "../config/db.js";
import { loadBoard } from "./roomsController.js";

export async function getAdminRoom(req, res) {
  const room = req.adminRoom;
  const workshops = await loadBoard(room.id);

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
  );

  const membersById = new Map();
  for (const row of memberRows.rows) {
    if (!membersById.has(row.id)) {
      membersById.set(row.id, {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        roles: [],
      });
    }
    if (row.role_id) {
      membersById.get(row.id).roles.push({
        id: row.role_id,
        name: row.role_name,
        workshopTitle: row.workshop_title,
      });
    }
  }

  return res.json({
    code: room.code,
    name: room.name,
    workshops,
    members: [...membersById.values()],
  });
}

export async function createWorkshop(req, res) {
  const result = await pool.query(
    "insert into workshops (room_id, title) values ($1, $2) returning id, title",
    [req.adminRoom.id, req.workshopTitle],
  );

  return res.status(201).json({ workshop: result.rows[0] });
}

export async function createRole(req, res) {
  const workshop = await pool.query(
    "select id from workshops where id = $1 and room_id = $2",
    [req.workshopId, req.adminRoom.id],
  );
  if (!workshop.rowCount) {
    return res
      .status(404)
      .json({ error: "That workshop is not on this board." });
  }

  const result = await pool.query(
    "insert into roles (workshop_id, name, capacity) values ($1, $2, $3) returning id, name, capacity",
    [req.workshopId, req.role.name, req.role.capacity],
  );

  return res.status(201).json({ role: result.rows[0] });
}

export async function deleteRole(req, res) {
  const result = await removeRole({
    workshopId: req.workshopId,
    roleId: req.roleId,
    roomId: req.adminRoom.id,
  });
  if (result.status !== 204) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.status(204).end();
}

export async function deleteWorkshop(req, res) {
  const result = await removeWorkshop({
    workshopId: req.workshopId,
    roomId: req.adminRoom.id,
  });
  if (result.status !== 204) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.status(204).end();
}

async function removeRole({ workshopId, roleId, roomId }) {
  const client = await pool.connect();
  try {
    await client.query("begin");

    const role = await client.query(
      `select r.id
         from roles r
         join workshops w on w.id = r.workshop_id
        where r.id = $1 and r.workshop_id = $2 and w.room_id = $3
        for update of r`,
      [roleId, workshopId, roomId],
    );

    if (!role.rowCount) {
      await client.query("rollback");
      return { status: 404, error: "That role is not on this board." };
    }

    const claims = await client.query(
      "select count(*)::int as filled from claims where role_id = $1",
      [roleId],
    );

    if (claims.rows[0].filled > 0) {
      await client.query("rollback");
      return {
        status: 409,
        error: "Release the claims on this role before deleting it.",
      };
    }

    await client.query("delete from roles where id = $1", [roleId]);
    await client.query("commit");
    return { status: 204 };
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function removeWorkshop({ workshopId, roomId }) {
  const client = await pool.connect();
  try {
    await client.query("begin");

    const workshop = await client.query(
      "select id from workshops where id = $1 and room_id = $2 for update",
      [workshopId, roomId],
    );

    if (!workshop.rowCount) {
      await client.query("rollback");
      return { status: 404, error: "That workshop is not on this board." };
    }

    // Lock the roles so a claim cannot slip in between the count and the delete.
    await client.query(
      "select id from roles where workshop_id = $1 for update",
      [workshopId],
    );

    const claims = await client.query(
      `select count(*)::int as filled
         from claims c
         join roles r on r.id = c.role_id
        where r.workshop_id = $1`,
      [workshopId],
    );

    if (claims.rows[0].filled > 0) {
      await client.query("rollback");
      return {
        status: 409,
        error: "Release the claims in this workshop before deleting it.",
      };
    }

    await client.query("delete from workshops where id = $1", [workshopId]);
    await client.query("commit");
    return { status: 204 };
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
