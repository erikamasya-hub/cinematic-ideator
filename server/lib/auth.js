/**
 * Helper auth: satu user saja, password pakai crypto (scrypt).
 */
import crypto from "node:crypto";

const SALT_LEN = 16;
const KEY_LEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_LEN).toString("hex");
  const hash = crypto.scryptSync(password, salt, KEY_LEN).toString("hex");
  return `${salt}.${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !password) return false;
  const [salt, hash] = stored.split(".");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, KEY_LEN).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

export function getUserId(req) {
  const id = req.headers["x-user-id"] || req.body?.user_id || req.query?.user_id;
  if (!id) {
    const err = new Error("user_id required");
    err.statusCode = 401;
    throw err;
  }
  return id;
}
