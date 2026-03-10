# Studio Prompt Video AI

Aplikasi web mandiri untuk membuat prompt video AI multi-adegan. Alat produksi internal dengan arsitektur ringan: Node.js + Neon PostgreSQL + frontend React.

## Teknologi

- **Frontend**: Vite, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Node.js, Express
- **Database**: Neon PostgreSQL

## Persiapan

1. Pasang dependensi:
   ```bash
   npm install
   ```

2. Salin variabel lingkungan:
   - `DATABASE_URL` – connection string Neon PostgreSQL
   - `GEMINI_API_KEY` (opsional) – untuk proxy AI (analisis karakter, blueprint, adegan)

3. Jalankan migrasi database di Neon (lihat `server/migrations/README.md`).

## Menjalankan Aplikasi

**Mode development (server + frontend):**
```bash
npm run dev
```
Server berjalan di http://localhost:3000. Frontend development dengan HMR: jalankan `npm run dev:client` di terminal terpisah (port 8080) dengan proxy `/api` ke server.

**Hanya server (setelah build frontend):**
```bash
npm run build
npm run start
```
Aplikasi dilayani dari `dist/` di http://localhost:3000.

## Deploy ke Vercel (production)

1. Push repo ke GitHub dan impor di [Vercel](https://vercel.com).
2. Set environment variables di Vercel: `DATABASE_URL`, `NODE_ENV=production`, dan API key AI jika dipakai (mis. `GEMINI_API_KEY`).
3. Deploy: Vercel akan menjalankan `npm run build` (Vite build ke `public/`) dan menjalankan Express sebagai serverless function. File statis disajikan dari `public/`.

File yang tidak perlu production (gambar sampel, api-keys.json) sudah dihapus/di-ignore.

## Skrip

| Skrip | Keterangan |
|-------|------------|
| `npm run dev` | Menjalankan server Node (port 3000) |
| `npm run dev:client` | Menjalankan Vite dev server (port 8080, proxy /api) |
| `npm run build` | Build frontend ke `dist/` |
| `npm run start` | Menjalankan server (production) |
| `npm run lint` | ESLint |

## Struktur Proyek

- `server/` – Backend Express: koneksi DB, API minimal, proxy AI, serving static
- `src/` – Frontend React: halaman, komponen, state & cache di sisi klien
- Logika utama (editor blueprint, editor adegan, cache, pemrosesan gambar karakter) berjalan di klien.
