-- Models & model default per penyedia AI (dipisah koma; default = model pertama)
ALTER TABLE ai_providers ADD COLUMN IF NOT EXISTS models TEXT;
ALTER TABLE ai_providers ADD COLUMN IF NOT EXISTS default_model TEXT;
