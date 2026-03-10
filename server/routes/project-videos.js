import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    getUserId(req);
    const projectId = req.query.project_id;
    if (!projectId) return res.status(400).json({ error: "project_id required" });
    const r = await query("SELECT * FROM project_videos WHERE project_id = $1", [projectId]);
    res.json(r.rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project_videos list", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    getUserId(req);
    const { project_id, video_url, source_type } = req.body;
    const r = await query(
      `INSERT INTO project_videos (project_id, video_url, source_type) VALUES ($1, $2, $3) RETURNING *`,
      [project_id, video_url || "", source_type ?? "cdn"]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project_video create", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    getUserId(req);
    const r = await query("DELETE FROM project_videos WHERE id = $1 RETURNING id", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: "Video tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("project_video delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const projectVideosRouter = router;
