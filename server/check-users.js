/**
 * Cek isi tabel users (untuk debug login).
 * Jalankan: node server/check-users.js
 */
import "dotenv/config";
import { query, pool } from "./database.js";
import { verifyPassword } from "./lib/auth.js";

const DEV_PASSWORD = "admin123";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL tidak diset di .env");
    process.exit(1);
  }

  try {
    const r = await query(`
      SELECT id, email, username,
             (password_hash IS NOT NULL) AS has_password,
             length(password_hash::text) AS hash_length
      FROM users
      ORDER BY created_at
    `);

    console.log("📋 Isi tabel users:\n");
    if (!r.rows.length) {
      console.log("   (kosong — belum ada akun)");
      console.log("\n💡 Jalankan seed untuk buat akun dev: node server/seed.js");
      return;
    }

    for (const row of r.rows) {
      console.log("   id:", row.id);
      console.log("   email:", row.email ?? "(null)");
      console.log("   username:", row.username ?? "(null)");
      console.log("   has password_hash:", row.has_password);
      if (row.has_password) {
        const u = await query("SELECT password_hash FROM users WHERE id = $1", [row.id]);
        const ok = verifyPassword(DEV_PASSWORD, u.rows[0].password_hash);
        console.log("   verifikasi password '" + DEV_PASSWORD + "':", ok ? "✅ OK" : "❌ salah");
      } else {
        console.log("   → Akun ini belum punya kata sandi. Jalankan: node server/seed.js");
      }
      console.log("");
    }

    console.log("💡 Login dev pakai: username 'admin' atau email 'admin@studio.local', password 'admin123'");
    console.log("   Kalau has_password false atau verifikasi salah, jalankan: node server/seed.js\n");
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
