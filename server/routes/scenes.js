import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    getUserId(req);
    const projectId = req.query.project_id;
    if (!projectId) return res.status(400).json({ error: "project_id required" });
    const r = await query(
      "SELECT * FROM scenes WHERE project_id = $1 ORDER BY scene_number",
      [projectId]
    );
    res.json(r.rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("scenes list", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    getUserId(req);
    const { project_id, scene_number, duration_seconds, scene_description, prompt_json } = req.body;
    const r = await query(
      `INSERT INTO scenes (project_id, scene_number, duration_seconds, scene_description, prompt_json)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        project_id,
        scene_number ?? 1,
        duration_seconds ?? 8,
        scene_description ?? null,
        prompt_json ? JSON.stringify(prompt_json) : null,
      ]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("scene create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    getUserId(req);
    const { scene_number, duration_seconds, scene_description, prompt_json } = req.body;
    const r = await query(
      `UPDATE scenes SET scene_number = COALESCE($2, scene_number), duration_seconds = COALESCE($3, duration_seconds),
       scene_description = COALESCE($4, scene_description), prompt_json = COALESCE($5, prompt_json)
       WHERE id = $1 RETURNING *`,
      [
        req.params.id,
        scene_number,
        duration_seconds,
        scene_description,
        prompt_json ? JSON.stringify(prompt_json) : undefined,
      ]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Adegan tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("scene patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    getUserId(req);
    const r = await query("DELETE FROM scenes WHERE id = $1 RETURNING id", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: "Adegan tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("scene delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const scenesRouter = router;
