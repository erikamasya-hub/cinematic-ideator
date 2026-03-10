# Migrasi Database Neon

Jalankan skema sekali di database Neon:

1. Buka [Neon Console](https://console.neon.tech) → pilih project → SQL Editor.
2. Salin isi `001_schema.sql` dan jalankan.

Atau dari CLI (dengan `psql` dan `DATABASE_URL`):

```bash
psql "$DATABASE_URL" -f server/migrations/001_schema.sql
```

Tabel yang dibuat: `users`, `projects`, `scenes`, `characters`, `prompt_templates`, `dropdown_categories`, `dropdown_options`, `ai_providers`, `ai_api_keys`, `ai_usage_logs`, `project_videos`.

**Satu akun:** Jalankan `002_single_user.sql` untuk menambah kolom `username` dan `password_hash` di `users`, atau biarkan seed menjalankan ALTER otomatis. Aplikasi hanya mendukung **satu akun**; templates dan dropdown sama untuk semua (milik akun itu).
