import { Router } from "express";
import { query } from "../database.js";
import { getUserId } from "../lib/auth.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query(
      `SELECT c.*, (SELECT json_agg(json_build_object('id', o.id, 'label', o.label, 'value', o.value, 'prompt_text', o.prompt_text) ORDER BY o.created_at) FROM dropdown_options o WHERE o.category_id = c.id) AS dropdown_options
       FROM dropdown_categories c WHERE c.user_id = $1 ORDER BY c.name`,
      [userId]
    );
    const rows = r.rows.map((row) => ({
      ...row,
      dropdown_options: row.dropdown_options || [],
    }));
    res.json(rows);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("dropdowns list", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, slug } = req.body;
    const r = await query(
      "INSERT INTO dropdown_categories (user_id, name, slug) VALUES ($1, $2, $3) RETURNING *",
      [userId, name || "Kategori", slug || (name || "kategori").toLowerCase().replace(/\s+/g, "-")]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("dropdown category create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/categories/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { name, slug } = req.body;
    const r = await query(
      `UPDATE dropdown_categories SET name = COALESCE($2, name), slug = COALESCE($3, slug)
       WHERE id = $1 AND user_id = $4 RETURNING *`,
      [req.params.id, name, slug, userId]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Kategori tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("dropdown category patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    const userId = getUserId(req);
    const r = await query("DELETE FROM dropdown_categories WHERE id = $1 AND user_id = $2 RETURNING id", [
      req.params.id,
      userId,
    ]);
    if (!r.rowCount) return res.status(404).json({ error: "Kategori tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    if (e.statusCode === 401) return res.status(401).json({ error: e.message });
    console.error("dropdown category delete", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/options", async (req, res) => {
  try {
    const { category_id, label, value, prompt_text } = req.body;
    const r = await query(
      "INSERT INTO dropdown_options (category_id, label, value, prompt_text) VALUES ($1, $2, $3, $4) RETURNING *",
      [category_id, label || "Option", value ?? label ?? "option", prompt_text ?? null]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    console.error("dropdown option create", e);
    res.status(500).json({ error: e.message });
  }
});

router.patch("/options/:id", async (req, res) => {
  try {
    const updates = [];
    const values = [req.params.id];
    let n = 2;
    if (req.body.label !== undefined) {
      updates.push(`label = $${n}`);
      values.push(req.body.label);
      n++;
    }
    if (req.body.value !== undefined) {
      updates.push(`value = $${n}`);
      values.push(req.body.value);
      n++;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "prompt_text")) {
      updates.push(`prompt_text = $${n}`);
      values.push(req.body.prompt_text ?? null);
      n++;
    }
    if (updates.length === 0) return res.status(400).json({ error: "Tidak ada field untuk diupdate" });
    const r = await query(
      `UPDATE dropdown_options SET ${updates.join(", ")} WHERE id = $1 RETURNING *`,
      values
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Opsi tidak ditemukan" });
    res.json(r.rows[0]);
  } catch (e) {
    console.error("dropdown option patch", e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/options/:id", async (req, res) => {
  try {
    const r = await query("DELETE FROM dropdown_options WHERE id = $1 RETURNING id", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: "Opsi tidak ditemukan" });
    res.status(204).send();
  } catch (e) {
    console.error("dropdown option delete", e);
    res.status(500).json({ error: e.message });
  }
});

export const dropdownsRouter = router;
