/**
 * Test koneksi ke Neon PostgreSQL
 * Jalankan: node server/test-connection.js
 */
import "dotenv/config";
import { pool, query } from "./database.js";

async function test() {
  console.log("🔌 Testing koneksi ke Neon PostgreSQL...\n");

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL tidak diset di .env");
    process.exit(1);
  }

  try {
    const res = await pool.query("SELECT now() AS now, current_database() AS db");
    console.log("✅ Koneksi berhasil!");
    console.log("   Waktu server:", res.rows[0].now);
    console.log("   Database:", res.rows[0].db);

    const tables = await query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    console.log("\n📋 Tabel yang ada:", tables.rows.map((r) => r.table_name).join(", "));

    const counts = await query(`
      SELECT
        (SELECT count(*) FROM users) AS users,
        (SELECT count(*) FROM projects) AS projects,
        (SELECT count(*) FROM characters) AS characters,
        (SELECT count(*) FROM dropdown_categories) AS dropdown_categories,
        (SELECT count(*) FROM prompt_templates) AS templates,
        (SELECT count(*) FROM ai_providers) AS ai_providers
    `);
    const c = counts.rows[0];
    console.log("\n📊 Jumlah data saat ini:");
    console.log("   users:", c.users, "| projects:", c.projects, "| characters:", c.characters);
    console.log("   dropdown_categories:", c.dropdown_categories, "| templates:", c.templates, "| ai_providers:", c.ai_providers);
    console.log("\n✅ Test selesai.");
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

test();
