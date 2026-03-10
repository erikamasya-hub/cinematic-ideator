-- Prompt/parameter per opsi dropdown (contoh: lokasi "gunung" -> "kondisi gunung terang, langit biru")
ALTER TABLE dropdown_options ADD COLUMN IF NOT EXISTS prompt_text TEXT;
