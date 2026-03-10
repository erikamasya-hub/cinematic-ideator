/**
 * Test auth & API setelah seed (satu akun, pakai password)
 */
const API = "http://localhost:3000";

async function testAuth() {
  console.log("🔐 Testing Auth & API (satu akun)...\n");

  try {
    const status = await fetch(`${API}/api/auth/status`).then((r) => r.json());
    console.log("✅ GET /api/auth/status:", status);

    const res = await fetch(`${API}/api/auth/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@studio.local", password: "admin123" }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || res.statusText);
    console.log("✅ POST /api/auth/session (login):", { user_id: data.user_id?.slice(0, 8) + "...", email: data.email, username: data.username });

    const userId = data.user_id;
    const headers = { "Content-Type": "application/json", "X-User-Id": userId };

    const projects = await fetch(`${API}/api/projects`, { headers }).then((r) => r.json());
    console.log("✅ GET /api/projects:", Array.isArray(projects) ? projects.length + " proyek" : projects);

    const dropdowns = await fetch(`${API}/api/dropdowns`, { headers }).then((r) => r.json());
    console.log("✅ GET /api/dropdowns:", Array.isArray(dropdowns) ? dropdowns.length + " kategori" : dropdowns);

    console.log("\n🎉 Semua endpoint OK. Satu akun: admin@studio.local / admin / admin123");
  } catch (err) {
    console.error("❌ Error:", err.message);
    console.log("\n💡 Pastikan server jalan: npm run dev. Jalankan seed: npm run db:seed");
    process.exit(1);
  }
}

testAuth();
