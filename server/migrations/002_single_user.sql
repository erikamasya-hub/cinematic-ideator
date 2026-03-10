-- Satu akun saja: tambah username & password_hash di users
ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Opsional: komentar bahwa aplikasi hanya mendukung 1 user (diberlakukan di aplikasi)
