import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query(
      "SELECT * FROM characters WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    res.json(r.rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("characters list", e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("SELECT * FROM characters WHERE id = $1 AND user_id = $2", [
      req.params.id,
      userId,
    ]);
    if (!r.rows[0]) return res.status(404).json({ error: "Karakter tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("character get", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, description_prompt, visual_style, cdn_image_url, generated_prompt } = req.body;
    const r = await query(
      `INSERT INTO characters (user_id, name, description_prompt, visual_style, cdn_image_url, generated_prompt)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, name || "Unnamed", description_prompt ?? null, visual_style ?? null, cdn_image_url ?? null, generated_prompt ?? null]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("character create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, description_prompt, visual_style, cdn_image_url, generated_prompt } = req.body;
    const r = await query(
      `UPDATE characters SET name = COALESCE($2, name), description_prompt = COALESCE($3, description_prompt),
       visual_style = COALESCE($4, visual_style), cdn_image_url = COALESCE($5, cdn_image_url),
       generated_prompt = COALESCE($6, generated_prompt)
       WHERE id = $1 AND user_id = $7 RETURNING *`,
      [req.params.id, name, description_prompt, visual_style, cdn_image_url, generated_prompt, userId]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Karakter tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("character patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("DELETE FROM characters WHERE id = $1 AND user_id = $2 RETURNING id", [
      req.params.id,
      userId,
    ]);
    if (!r.rowCount) return res.status(404).json({ error: "Karakter tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("character delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const charactersRouter = router;
