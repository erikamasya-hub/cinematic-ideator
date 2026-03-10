import { Router } from "express";
import { query } from "../database.js";
import { hashPassword, verifyPassword, getUserId } from "../lib/auth.js";

const router = Router();

// GET /api/auth/status — cek apakah sudah ada akun (hanya 1 akun; yang punya password_hash)
router.get("/status", async (_req, res) => {
  try {
    const r = await query(
      "SELECT id, email, username FROM users WHERE password_hash IS NOT NULL LIMIT 1"
    );
    if (!r.rows[0]) {
      return res.json({ hasAccount: false });
    }
    res.json({
      hasAccount: true,
      email: r.rows[0].email,
      username: r.rows[0].username || null,
    });
  } catch (e) {
    console.error("auth/status", e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/auth/session — login atau buat akun (hanya 1 akun)
// Login: body { login, password } — login = email ATAU username (satu field saja)
// Daftar: body { email, username?, password }
// Untuk login kita pakai user yang punya password_hash (akun yang sudah di-seed/set)
router.post("/session", async (req, res) => {
  try {
    const { email, username, password, login } = req.body || {};
    const existing = await query(
      "SELECT id, email, username, password_hash FROM users WHERE password_hash IS NOT NULL LIMIT 1"
    );
    const user = existing.rows[0];

    if (user) {
      if (!user.password_hash) {
        return res.status(400).json({
          error: "Akun belum punya kata sandi. Jalankan di server: node server/seed.js",
        });
      }
      const loginValue = (login ?? email ?? username);
      if (!password) return res.status(400).json({ error: "Kata sandi wajib." });
      if (loginValue === undefined || loginValue === null || String(loginValue).trim() === "") {
        return res.status(400).json({ error: "Email atau username wajib." });
      }
      const trimLogin = String(loginValue).trim();
      const dbEmail = user.email != null ? String(user.email).trim() : "";
      const dbUsername = user.username != null ? String(user.username).trim() : "";
      const match = dbEmail === trimLogin || dbUsername === trimLogin;
      if (!match) return res.status(401).json({ error: "Email/username atau kata sandi salah." });
      const ok = verifyPassword(password, user.password_hash);
      if (!ok) return res.status(401).json({ error: "Email/username atau kata sandi salah." });
      return res.json({
        user_id: user.id,
        email: user.email,
        username: user.username || null,
      });
    }

    if (!email || !password) {
      return res.status(400).json({ error: "Email dan kata sandi wajib untuk membuat akun." });
    }
    const uname = (username || email.split("@")[0]).trim().slice(0, 100);
    const password_hash = hashPassword(password);
    const ins = await query(
      "INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3) RETURNING id, email, username",
      [email.trim(), uname || null, password_hash]
    );
    const u = ins.rows[0];
    return res.status(201).json({
      user_id: u.id,
      email: u.email,
      username: u.username || null,
    });
  } catch (e) {
    console.error("auth/session", e);
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/auth/me — ganti email, username, atau password
router.patch("/me", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { email, username, new_password, current_password } = req.body || {};
    const r = await query("SELECT id, email, username, password_hash FROM users WHERE id = $1", [userId]);
    const u = r.rows[0];
    if (!u) return res.status(404).json({ error: "Pengguna tidak ditemukan." });

    const updates = [];
    const values = [];
    let i = 1;

    if (email !== undefined && String(email).trim()) {
      updates.push(`email = $${i++}`);
      values.push(String(email).trim());
    }
    if (username !== undefined) {
      updates.push(`username = $${i++}`);
      values.push(String(username).trim().slice(0, 100) || null);
    }
    if (new_password !== undefined && String(new_password).length >= 6) {
      if (!current_password || !verifyPassword(current_password, u.password_hash)) {
        return res.status(400).json({ error: "Kata sandi saat ini salah." });
      }
      updates.push(`password_hash = $${i++}`);
      values.push(hashPassword(String(new_password)));
    }

    if (updates.length === 0) {
      return res.json({ user_id: u.id, email: u.email, username: u.username || null });
    }
    values.push(userId);
    await query(
      `UPDATE users SET ${updates.join(", ")} WHERE id = $${i} RETURNING id, email, username`,
      values
    );
    const updated = await query("SELECT id, email, username FROM users WHERE id = $1", [userId]);
    return res.json({
      user_id: updated.rows[0].id,
      email: updated.rows[0].email,
      username: updated.rows[0].username || null,
    });
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("auth/me", e);
    res.status(500).json({ error: e.message });
  }
});

export const authRouter = router;
