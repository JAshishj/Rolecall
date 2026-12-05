import { pool } from "../config/db.js";
import { hashToken } from "../config/security.js";
import { asyncHandler } from "./asyncHandler.js";

export const verifyMember = asyncHandler(async (req, res, next) => {
  const token = req.get("x-member-token");
  if (!token) {
    return res.status(401).json({ error: "Join the board first." });
  }

  const result = await pool.query(
    "select id, name, room_id from members where token_hash = $1",
    [hashToken(token)],
  );
  if (!result.rowCount) {
    return res
      .status(401)
      .json({ error: "Your session is no longer valid. Join again." });
  }

  req.member = result.rows[0];
  return next();
});
