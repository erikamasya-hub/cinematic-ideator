import { Router } from "express";

const router = Router();

// POST /api/ai/generate — generate hanya dari client (browser) via Unified AI (env).
router.post("/generate", (_req, res) => {
  res.status(501).json({
    error: "Generate hanya dari client. Konfigurasi Unified AI di .env (VITE_UNIFIED_AI_URL, VITE_UNIFIED_AI_KEY).",
  });
});

export const aiRouter = router;
