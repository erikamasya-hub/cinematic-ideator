-- Hasil AI (JSON) dari generate prompt karakter
ALTER TABLE characters ADD COLUMN IF NOT EXISTS generated_prompt TEXT;
