import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { query } from "./database.js";
import { projectsRouter } from "./routes/projects.js";
import { charactersRouter } from "./routes/characters.js";
import { dropdownsRouter } from "./routes/dropdowns.js";
import { templatesRouter } from "./routes/templates.js";
import { authRouter } from "./routes/auth.js";
import { aiRouter } from "./routes/ai.js";
import { scenesRouter } from "./routes/scenes.js";
import { projectVideosRouter } from "./routes/project-videos.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Migrasi kolom opsional (tanpa mengganggu jika sudah ada)
async function ensureOptionalColumns() {
  try {
    await query("ALTER TABLE ai_api_keys ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0");
    await query("ALTER TABLE characters ADD COLUMN IF NOT EXISTS generated_prompt TEXT");
    // Migrasi 006: Context
    await query("ALTER TABLE projects ADD COLUMN IF NOT EXISTS selected_characters JSONB DEFAULT '[]'::jsonb");
    await query("ALTER TABLE projects ADD COLUMN IF NOT EXISTS selected_parameters JSONB DEFAULT '{}'::jsonb");
  } catch (e) {
    // Migrasi opsional; gagal silent kecuali debug
  }
}
ensureOptionalColumns().catch(() => {});

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));

app.use("/api/auth", authRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/characters", charactersRouter);
app.use("/api/dropdowns", dropdownsRouter);
app.use("/api/templates", templatesRouter);
app.use("/api/ai", aiRouter);
app.use("/api/scenes", scenesRouter);
app.use("/api/project-videos", projectVideosRouter);

const isProd = process.env.NODE_ENV === "production";
const isVercel = process.env.VERCEL === "1";
const distPath = path.join(__dirname, "..", "dist");

// Di Vercel: static disajikan dari public/ via CDN, bukan express.static
if (isProd && !isVercel && distPath) {
  app.use(express.static(distPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else if (!isVercel) {
  app.get("/", (_req, res) => {
    res.send(`
      <h1>Studio Prompt Video AI</h1>
      <p>Server API berjalan. Untuk development frontend:</p>
      <pre>npm run dev:client</pre>
      <p>Lalu buka <a href="http://localhost:8080">http://localhost:8080</a> (proxy /api ke sini).</p>
    `);
  });
  // Refresh di /api-keys, /projects, dll.: redirect ke frontend (Vite) agar SPA dapat index.html
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) return res.status(404).send("Cannot " + req.method + " " + req.path);
    const origin = process.env.VITE_ORIGIN;
    const frontendUrl = origin || "http://" + (req.get("host") || "localhost:3000").replace(/:3000$/, ":8080");
    res.redirect(302, frontendUrl + req.path);
  });
}

// Hanya listen saat jalan lokal (bukan di Vercel)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    if (process.env.NODE_ENV !== "production") console.log("Server", PORT);
    if (!process.env.DATABASE_URL) console.warn("DATABASE_URL tidak diset.");
  });
}

export default app;
