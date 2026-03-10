/**
 * Reset auth: hapus semua data users dan tabel terkait, lalu buat ulang 1 akun (admin / admin123).
 * Jalankan: node server/reset-auth-db.js
 *
 * Peringatan: Semua projects, characters, templates, dropdowns, ai_providers akan ikut terhapus.
 */
import "dotenv/config";
import { query, pool } from "./database.js";
import { runSeed } from "./seed.js";

async function resetAuth() {
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL tidak diset di .env");
    process.exit(1);
  }

  console.log("🔄 Reset auth database...\n");

  try {
    // Pastikan kolom auth ada (seperti di seed)
    await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT").catch(() => {});
    await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT").catch(() => {});

    // Hapus semua data: urutan agar FK tidak error (anak dulu, baru orang tua)
    // CASCADE = truncate juga tabel yang punya FK ke tabel ini
    const tables =
      "ai_usage_logs, ai_api_keys, ai_providers, dropdown_options, dropdown_categories, " +
      "scenes, project_videos, projects, characters, prompt_templates, users";

    await query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);
    console.log("✅ Semua data auth dan tabel terkait sudah dihapus.\n");

    // Buat ulang 1 akun + data seed
    await runSeed();
    console.log("\n✅ Reset selesai. Login: username 'admin' / password 'admin123'\n");
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

resetAuth();
