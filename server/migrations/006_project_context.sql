
-- Menambahkan kolom untuk menyimpan konteks karakter dan parameter tambahan di tabel projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS selected_characters JSONB DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS selected_parameters JSONB DEFAULT '{}'::jsonb;
