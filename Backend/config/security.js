import crypto from "node:crypto";

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function sameHash(expected, actual) {
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function normalizeCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

export function randomToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function newRoomCode() {
  return `ROOM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
