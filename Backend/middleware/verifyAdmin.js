import { pool } from "../config/db.js";
import { hashToken, normalizeCode, sameHash } from "../config/security.js";
import { asyncHandler } from "./asyncHandler.js";

export const verifyAdmin = asyncHandler(async (req, res, next) => {
  const code = normalizeCode(req.params.code);
  const token = req.get("x-admin-token");

  if (!token) {
    return res.status(401).json({ error: "Admin key missing." });
  }

  const result = await pool.query(
    "select id, code, name, admin_token_hash from rooms where code = $1",
    [code],
  );

  if (!result.rowCount) {
    return res
      .status(404)
      .json({ error: "Room not found. Check the code and try again." });
  }

  const room = result.rows[0];
  if (
    !room.admin_token_hash ||
    !sameHash(room.admin_token_hash, hashToken(token))
  ) {
    return res
      .status(401)
      .json({ error: "That admin key is not valid for this room." });
  }

  req.adminRoom = room;
  return next();
});
