import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query(
      "SELECT * FROM prompt_templates WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    res.json(r.rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("templates list", e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("SELECT * FROM prompt_templates WHERE id = $1 AND user_id = $2", [
      req.params.id,
      userId,
    ]);
    if (!r.rows[0]) return res.status(404).json({ error: "Template tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("template get", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { template_name, description, preview_cdn_image, prompt_structure } = req.body;
    const r = await query(
      `INSERT INTO prompt_templates (user_id, template_name, description, preview_cdn_image, prompt_structure)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        userId,
        template_name || "Template",
        description ?? null,
        preview_cdn_image ?? null,
        prompt_structure ? JSON.stringify(prompt_structure) : null,
      ]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("template create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { template_name, description, preview_cdn_image, prompt_structure } = req.body;
    const r = await query(
      `UPDATE prompt_templates SET template_name = COALESCE($2, template_name), description = COALESCE($3, description),
       preview_cdn_image = COALESCE($4, preview_cdn_image), prompt_structure = COALESCE($5, prompt_structure)
       WHERE id = $1 AND user_id = $6 RETURNING *`,
      [
        req.params.id,
        template_name,
        description,
        preview_cdn_image,
        prompt_structure ? JSON.stringify(prompt_structure) : undefined,
        userId,
      ]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Template tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("template patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("DELETE FROM prompt_templates WHERE id = $1 AND user_id = $2 RETURNING id", [
      req.params.id,
      userId,
    ]);
    if (!r.rowCount) return res.status(404).json({ error: "Template tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("template delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const templatesRouter = router;
