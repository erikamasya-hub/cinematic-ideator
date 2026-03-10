import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query(
      "SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100",
      [userId]
    );
    res.json(r.rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("projects list", e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("SELECT * FROM projects WHERE id = $1 AND user_id = $2", [
      req.params.id,
      userId,
    ]);
    if (!r.rows[0]) return res.status(404).json({ error: "Proyek tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project get", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { title, idea_prompt, duration_seconds, scene_count, template_used, selected_characters, selected_parameters } = req.body;
    const r = await query(
      `INSERT INTO projects (user_id, title, idea_prompt, duration_seconds, scene_count, template_used, selected_characters, selected_parameters)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        userId,
        title || "Proyek Baru",
        idea_prompt ?? null,
        duration_seconds ?? 60,
        scene_count ?? 8,
        template_used ?? null,
        JSON.stringify(selected_characters || []),
        JSON.stringify(selected_parameters || {}),
      ]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { title, idea_prompt, duration_seconds, scene_count, template_used, selected_characters, selected_parameters } = req.body;
    
    // Helper to handle JSON/undefined
    const selChars = selected_characters !== undefined ? JSON.stringify(selected_characters) : null;
    const selParams = selected_parameters !== undefined ? JSON.stringify(selected_parameters) : null;

    const r = await query(
      `UPDATE projects SET 
         title = COALESCE($2, title), 
         idea_prompt = COALESCE($3, idea_prompt),
         duration_seconds = COALESCE($4, duration_seconds), 
         scene_count = COALESCE($5, scene_count),
         template_used = COALESCE($6, template_used),
         selected_characters = COALESCE($8::jsonb, selected_characters),
         selected_parameters = COALESCE($9::jsonb, selected_parameters),
         updated_at = now()
       WHERE id = $1 AND user_id = $7 RETURNING *`,
      [
        req.params.id,
        title,
        idea_prompt,
        duration_seconds,
        scene_count,
        template_used,
        userId,
        selChars,
        selParams
      ]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Proyek tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id", [
      req.params.id,
      userId,
    ]);
    if (!r.rowCount) return res.status(404).json({ error: "Proyek tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const projectsRouter = router;
