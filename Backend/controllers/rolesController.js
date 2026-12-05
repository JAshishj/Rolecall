import { pool } from "../config/db.js";

/**
 * Claim one seat.
 *
 * The role row is locked with SELECT ... FOR UPDATE before counting claims.
 * If two people tap the last seat at the same time, the second transaction
 * waits for the first to commit, then sees the updated count.
 */
async function claimSeat({ roleId, memberId, roomId }) {
  const client = await pool.connect();

  try {
    await client.query("begin");

    const roleResult = await client.query(
      `select r.id, r.capacity, w.room_id
         from roles r
         join workshops w on w.id = r.workshop_id
        where r.id = $1
        for update of r`,
      [roleId],
    );

    if (!roleResult.rowCount || roleResult.rows[0].room_id !== roomId) {
      await client.query("rollback");
      return { status: 404, error: "That role is not on your board." };
    }

    const existing = await client.query(
      "select 1 from claims where role_id = $1 and member_id = $2",
      [roleId, memberId],
    );

    if (existing.rowCount) {
      await client.query("rollback");
      return { status: 409, error: "You already have this seat." };
    }

    const countResult = await client.query(
      "select count(*)::int as filled from claims where role_id = $1",
      [roleId],
    );

    const role = roleResult.rows[0];
    if (countResult.rows[0].filled >= role.capacity) {
      await client.query("rollback");
      return { status: 409, error: "This role just filled" };
    }

    await client.query(
      "insert into claims (role_id, member_id) values ($1, $2)",
      [roleId, memberId],
    );
    await client.query("commit");
    return { status: 201 };
  } catch (error) {
    await client.query("rollback").catch(() => {});
    if (error.code === "23505") {
      return { status: 409, error: "You already have this seat." };
    }
    throw error;
  } finally {
    client.release();
  }
}

async function releaseSeat({ roleId, memberId, roomId }) {
  const roleResult = await pool.query(
    `select r.id
       from roles r
       join workshops w on w.id = r.workshop_id
      where r.id = $1 and w.room_id = $2`,
    [roleId, roomId],
  );

  if (!roleResult.rowCount) {
    return { status: 404, error: "That role is not on your board." };
  }

  await pool.query("delete from claims where role_id = $1 and member_id = $2", [
    roleId,
    memberId,
  ]);
  return { status: 204 };
}

export async function claimRole(req, res) {
  const result = await claimSeat({
    roleId: req.roleId,
    memberId: req.member.id,
    roomId: req.member.room_id,
  });
  if (result.status === 201) {
    return res.status(201).json({ ok: true });
  }
  return res.status(result.status).json({ error: result.error });
}

export async function releaseRole(req, res) {
  const result = await releaseSeat({
    roleId: req.roleId,
    memberId: req.member.id,
    roomId: req.member.room_id,
  });
  if (result.status !== 204) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.status(204).end();
}
