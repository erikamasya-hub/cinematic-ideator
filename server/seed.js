/**
 * Seed: satu akun saja, semua data (dropdown, template, dll.) milik akun itu.
 * Jalankan setelah migrasi 002_single_user.sql (users punya username, password_hash).
 */
import "dotenv/config";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { query } from "./database.js";
import { hashPassword } from "./lib/auth.js";

const __filename = fileURLToPath(import.meta.url);

const DEFAULT_EMAIL = "admin@studio.local";
const DEFAULT_USERNAME = "admin";
const DEFAULT_PASSWORD = "admin123";

async function seed() {
  console.log("🌱 Seeding (1 akun, data global)...\n");

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL tidak diset di .env");
    process.exit(1);
  }

  try {
    await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT").catch(() => {});
    await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT").catch(() => {});

    const count = (await query("SELECT count(*) AS c FROM users")).rows[0].c;
    let uid;
    if (parseInt(count, 10) === 0) {
      const password_hash = hashPassword(DEFAULT_PASSWORD);
      const ins = await query(
        "INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3) RETURNING id",
        [DEFAULT_EMAIL, DEFAULT_USERNAME, password_hash]
      );
      uid = ins.rows[0].id;
      console.log("✅ Satu akun dibuat: email " + DEFAULT_EMAIL + ", username " + DEFAULT_USERNAME + ", password " + DEFAULT_PASSWORD);
    } else {
      const u = await query("SELECT id FROM users LIMIT 1");
      uid = u.rows[0].id;
      await query("UPDATE users SET email = $1, username = $2, password_hash = $3 WHERE id = $4", [
        DEFAULT_EMAIL,
        DEFAULT_USERNAME,
        hashPassword(DEFAULT_PASSWORD),
        uid,
      ]);
      console.log("✅ Satu akun sudah ada, diperbarui: email " + DEFAULT_EMAIL + ", username " + DEFAULT_USERNAME + ", password " + DEFAULT_PASSWORD);
    }

    // ---- 20 DROPDOWN CATEGORIES + minimal 5 opsi tiap kategori (Indonesia) + prompt_text ----
    const dropdowns = [
      {
        name: "Lokasi",
        slug: "lokasi",
        options: [
          { label: "Dalam Ruangan", value: "dalam_ruangan", prompt_text: "Interior ruangan, pencahayaan buatan atau dari jendela, suasana tertutup. Sesuaikan furniture dan dekorasi dengan konteks cerita." },
          { label: "Luar Ruangan", value: "luar_ruangan", prompt_text: "Lokasi outdoor, cahaya alami, langit terlihat. Bisa taman, jalan, atau lapangan." },
          { label: "Studio", value: "studio", prompt_text: "Latar studio dengan backdrop netral atau custom. Pencahayaan terkontrol, suasana profesional." },
          { label: "Alam Terbuka", value: "alam_terbuka", prompt_text: "Pemandangan alam: pepohonan, langit biru, mungkin gunung atau danau di kejauhan. Pencahayaan natural, suasana segar." },
          { label: "Kota", value: "kota", prompt_text: "Lingkungan urban: gedung, jalan, lalu lintas, atau trotoar. Siang atau malam dengan pencahayaan kota." },
          { label: "Pantai", value: "pantai", prompt_text: "Pantai dengan pasir, ombak, langit cerah atau sunset. Pencahayaan terang alami, suasana santai atau romantis." },
          { label: "Hutan", value: "hutan", prompt_text: "Hutan atau kebun dengan pepohonan rindang. Cahaya tembus dari dedaunan, suasana tenang atau sedikit misterius." },
        ],
      },
      {
        name: "Gaya Visual",
        slug: "gaya_visual",
        options: [
          { label: "Realistik", value: "realistik", prompt_text: "Gaya visual realistik, seperti film live-action. Tekstur dan pencahayaan natural." },
          { label: "Anime", value: "anime", prompt_text: "Gaya anime: garis jelas, warna bold, ekspresi karakteristik. Bisa modern atau klasik." },
          { label: "3D CGI", value: "3d_cgi", prompt_text: "Render 3D CGI, permukaan halus atau detail. Pencahayaan dan depth cinematic." },
          { label: "Sinematik", value: "sinematik", prompt_text: "Look sinematik: depth of field, color grading film-like, komposisi layar lebar." },
          { label: "Kartun", value: "kartun", prompt_text: "Gaya kartun: bentuk sederhana, warna cerah, cocok untuk konten ramah keluarga." },
          { label: "Minimalis", value: "minimalis", prompt_text: "Visual minimalis: elemen sedikit, warna terbatas, fokus pada pesan atau emosi." },
        ],
      },
      {
        name: "Mood",
        slug: "mood",
        options: [
          { label: "Ceria", value: "ceria", prompt_text: "Suasana ceria dan energik. Warna cerah, gerakan dinamis, ekspresi senang." },
          { label: "Dramatis", value: "dramatis", prompt_text: "Suasana dramatis: kontras cahaya, ketegangan emosional, momentum cerita kuat." },
          { label: "Misterius", value: "misterius", prompt_text: "Suasana misterius: pencahayaan redup, bayangan, rasa penasaran atau tegang." },
          { label: "Romantis", value: "romantis", prompt_text: "Suasana romantis: cahaya lembut, warna hangat, moment intim atau penuh perasaan." },
          { label: "Tegang", value: "tegang", prompt_text: "Suasana tegang: ritme cepat, ekspresi serius, musik atau visual menegangkan." },
          { label: "Netral", value: "netral", prompt_text: "Suasana netral dan seimbang. Fokus pada informasi atau narasi tanpa emosi ekstrem." },
        ],
      },
      {
        name: "Target Durasi",
        slug: "target_durasi",
        options: [
          { label: "15 detik", value: "15", prompt_text: "Video sangat singkat. Satu pesan utama, hook kuat, CTA singkat." },
          { label: "30 detik", value: "30", prompt_text: "Format pendek. Intro singkat, satu hingga dua adegan utama, penutup jelas." },
          { label: "60 detik", value: "60", prompt_text: "Durasi standar. Ruang untuk cerita singkat, 2–4 adegan dengan perkembangan jelas." },
          { label: "90 detik", value: "90", prompt_text: "Sedikit lebih panjang. Bisa narasi lebih dalam atau beberapa beat cerita." },
          { label: "120 detik", value: "120", prompt_text: "Video panjang. Cerita penuh dengan pembukaan, konflik/konten utama, dan penutup." },
        ],
      },
      {
        name: "Jenis Konten",
        slug: "jenis_konten",
        options: [
          { label: "Iklan", value: "iklan", prompt_text: "Format iklan: hook awal, tampilkan produk/manfaat, CTA jelas. Persuasi visual dan narasi." },
          { label: "Edukasi", value: "edukasi", prompt_text: "Konten edukasi: penjelasan terstruktur, visual pendukung, nada informatif dan jelas." },
          { label: "Cerita", value: "cerita", prompt_text: "Format cerita: karakter, konflik, resolusi. Alur naratif dengan emosi." },
          { label: "Musik", value: "musik", prompt_text: "Visual untuk musik: sinkron dengan beat, suasana mengalir, bisa abstrak atau naratif." },
          { label: "Dokumenter", value: "dokumenter", prompt_text: "Gaya dokumenter: narasi faktual, B-roll, suasana autentik dan informatif." },
        ],
      },
      {
        name: "Pencahayaan",
        slug: "pencahayaan",
        options: [
          { label: "Alami", value: "alami", prompt_text: "Pencahayaan alami dari matahari atau jendela. Soft atau hard light tergantung waktu." },
          { label: "Studio", value: "studio", prompt_text: "Pencahayaan studio: key, fill, back light terkontrol. Bersih dan profesional." },
          { label: "Neon", value: "neon", prompt_text: "Cahaya neon atau LED warna-warni. Suasana urban, nightlife, atau futuristik." },
          { label: "Lembut", value: "lembut", prompt_text: "Pencahayaan lembut dan diffused. Sedikit bayangan, cocok untuk portrait atau mood tenang." },
          { label: "Dramatis", value: "dramatis", prompt_text: "Pencahayaan dramatis: high contrast, chiaroscuro, bayangan kuat untuk ketegangan." },
        ],
      },
      {
        name: "Gerakan Kamera",
        slug: "gerakan_kamera",
        options: [
          { label: "Statis", value: "statis", prompt_text: "Kamera statis. Fokus pada aksi atau dialog dalam frame." },
          { label: "Zoom In", value: "zoom_in", prompt_text: "Gerakan zoom in: dari wide ke close-up. Menegaskan emosi atau detail penting." },
          { label: "Zoom Out", value: "zoom_out", prompt_text: "Zoom out: memperlihatkan konteks atau lingkungan. Reveal yang memukau." },
          { label: "Pan", value: "pan", prompt_text: "Pan horizontal atau vertikal. Mengikuti subjek atau memperlihatkan ruang." },
          { label: "Mengorbit", value: "orbit", prompt_text: "Kamera mengorbit subjek. Memberi dimensi dan kedalaman, terasa cinematic." },
        ],
      },
      {
        name: "Target Penonton",
        slug: "target_penonton",
        options: [
          { label: "Anak-anak", value: "anak", prompt_text: "Konten ramah anak: warna cerah, cerita sederhana, nada positif dan aman." },
          { label: "Remaja", value: "remaja", prompt_text: "Target remaja: gaya modern, relatable, bisa upbeat atau aspirasional." },
          { label: "Dewasa", value: "dewasa", prompt_text: "Konten dewasa: tema dalam, nada profesional atau menghibur sesuai konteks." },
          { label: "Keluarga", value: "keluarga", prompt_text: "Ramah keluarga: semua usia, nilai positif, tanpa konten sensitif." },
          { label: "Profesional", value: "profesional", prompt_text: "Target profesional: bahasa dan visual bisnis, kredibel, jelas." },
        ],
      },
      {
        name: "Waktu",
        slug: "waktu",
        options: [
          { label: "Pagi", value: "pagi", prompt_text: "Suasana pagi: cahaya lembut keemasan, langit cerah, aktivitas pagi." },
          { label: "Siang", value: "siang", prompt_text: "Siang hari: cahaya terang dari atas, bayangan pendek, suasana terik atau cerah." },
          { label: "Sore", value: "sore", prompt_text: "Sore: golden hour, cahaya hangat, panjang bayangan. Cocok untuk mood romantis atau tenang." },
          { label: "Malam", value: "malam", prompt_text: "Malam: pencahayaan buatan, lampu kota, atau bulan. Suasana misterius atau urban." },
          { label: "Fajar", value: "fajar", prompt_text: "Fajar: cahaya biru-oranye, kabut tipis, suasana transisi dari malam ke pagi." },
        ],
      },
      {
        name: "Musik",
        slug: "musik",
        options: [
          { label: "Upbeat", value: "upbeat", prompt_text: "Musik upbeat: tempo cepat, energi tinggi. Cocok untuk iklan atau konten ceria." },
          { label: "Tenang", value: "tenang", prompt_text: "Musik tenang: tempo lambat, instrumentasi minimal. Untuk mood contemplative." },
          { label: "Epik", value: "epik", prompt_text: "Musik epik: orkestra, build-up, cocok untuk reveal atau klimaks visual." },
          { label: "Elektronik", value: "elektronik", prompt_text: "Musik elektronik: beat, synth. Suasana modern atau futuristik." },
          { label: "Akustik", value: "akustik", prompt_text: "Musik akustik: gitar, piano. Hangat dan intim." },
        ],
      },
      {
        name: "Tema Warna",
        slug: "tema_warna",
        options: [
          { label: "Hangat", value: "hangat", prompt_text: "Palet hangat: oranye, merah, kuning. Suasana cozy atau energik." },
          { label: "Dingin", value: "dingin", prompt_text: "Palet dingin: biru, hijau, ungu. Tenang atau profesional." },
          { label: "Monokrom", value: "monokrom", prompt_text: "Hitam-putih atau satu hue dominan. Fokus pada bentuk dan kontras." },
          { label: "Pastel", value: "pastel", prompt_text: "Warna pastel: lembut, cocok untuk konten ramah atau dreamy." },
          { label: "Neon", value: "neon", prompt_text: "Warna neon: cerah dan bold. Suasana cyberpunk atau nightlife." },
        ],
      },
      {
        name: "Format Video",
        slug: "format_video",
        options: [
          { label: "Portrait", value: "portrait", prompt_text: "Format vertikal 9:16. Optimal untuk Instagram Reels, TikTok, Stories." },
          { label: "Landscape", value: "landscape", prompt_text: "Format landscape 16:9. Klasik YouTube atau layar lebar." },
          { label: "Persegi", value: "persegi", prompt_text: "Format persegi 1:1. Cocok feed Instagram atau thumbnail." },
          { label: "Vertikal", value: "vertikal", prompt_text: "Rasio vertikal. Fokus pada satu subjek atau teks." },
          { label: "Layar Lebar", value: "wide", prompt_text: "Layar lebar cinematic. Rasio 2.39:1 atau serupa untuk sinematik." },
        ],
      },
      {
        name: "Narasi",
        slug: "narasi",
        options: [
          { label: "Ada narator", value: "ada", prompt_text: "Ada suara narator: menjelaskan atau memandu cerita. Tone sesuai konten." },
          { label: "Tanpa narator", value: "tanpa", prompt_text: "Tanpa narator: cerita hanya lewat visual dan teks atau musik." },
          { label: "Suara karakter", value: "karakter", prompt_text: "Dialog atau suara karakter. Narasi dari tokoh dalam cerita." },
          { label: "Teks saja", value: "teks", prompt_text: "Hanya teks on-screen: subtitle, caption, atau title card." },
          { label: "Musik saja", value: "musik", prompt_text: "Tanpa dialog; musik dan sound design membawa emosi." },
        ],
      },
      {
        name: "Bahasa",
        slug: "bahasa",
        options: [
          { label: "Indonesia", value: "id", prompt_text: "Seluruh narasi dan teks dalam bahasa Indonesia. Gaya formal atau casual sesuai target." },
          { label: "Inggris", value: "en", prompt_text: "Narasi dan teks dalam bahasa Inggris. Cocok untuk audiens global." },
          { label: "Jawa", value: "jv", prompt_text: "Menggunakan bahasa Jawa. Sesuaikan tingkat (ngoko/krama) dengan konteks." },
          { label: "Sunda", value: "su", prompt_text: "Menggunakan bahasa Sunda. Nuansa lokal dan hangat." },
          { label: "Campuran", value: "mix", prompt_text: "Campuran bahasa (misalnya Indonesia + Inggris). Gaya casual atau kreatif." },
        ],
      },
      {
        name: "Kompleksitas",
        slug: "kompleksitas",
        options: [
          { label: "Sederhana", value: "sederhana", prompt_text: "Visual dan cerita sederhana. Satu ide utama, sedikit elemen." },
          { label: "Sedang", value: "sedang", prompt_text: "Kompleksitas sedang: beberapa elemen dan beat cerita, tetap mudah diikuti." },
          { label: "Rumit", value: "rumit", prompt_text: "Cerita atau visual lebih rumit. Beberapa lapisan narasi atau detail." },
          { label: "Sangat detail", value: "sangat_detail", prompt_text: "Sangat detail: world-building, banyak elemen visual dan naratif." },
          { label: "Minimal", value: "minimal", prompt_text: "Minimal: hanya elemen esensial. Fokus pada satu pesan atau emosi." },
        ],
      },
      {
        name: "Jumlah Karakter",
        slug: "jumlah_karakter",
        options: [
          { label: "Tanpa karakter", value: "0", prompt_text: "Tidak ada karakter manusia/hewan utama. Fokus pada produk, lingkungan, atau teks." },
          { label: "1 karakter", value: "1", prompt_text: "Satu karakter utama. Fokus pada satu tokoh sepanjang adegan." },
          { label: "2–3 karakter", value: "2_3", prompt_text: "Dua atau tiga karakter. Interaksi dan dialog mungkin. Beri ruang untuk masing-masing." },
          { label: "4–5 karakter", value: "4_5", prompt_text: "Empat hingga lima karakter. Grup atau ensemble. Atur blocking dan peran jelas." },
          { label: "Banyak", value: "banyak", prompt_text: "Banyak karakter (kerumunan atau grup besar). Fokus pada suasana atau satu tokoh utama di antara kerumunan." },
        ],
      },
      {
        name: "Gaya Cerita",
        slug: "gaya_cerita",
        options: [
          { label: "Linear", value: "linear", prompt_text: "Alur linear: awal–tengah–akhir. Mudah diikuti, klasik." },
          { label: "Non-linear", value: "non_linear", prompt_text: "Alur non-linear: flashback, parallel, atau potongan waktu. Buat transisi jelas." },
          { label: "Dokumenter", value: "dokumenter", prompt_text: "Gaya dokumenter: fakta, B-roll, narasi informatif." },
          { label: "Iklan singkat", value: "iklan", prompt_text: "Format iklan singkat: hook–manfaat–CTA. Padat dan persuasif." },
          { label: "Tutorial", value: "tutorial", prompt_text: "Format tutorial: langkah demi langkah, jelas dan terstruktur." },
        ],
      },
      {
        name: "Platform",
        slug: "platform",
        options: [
          { label: "YouTube", value: "youtube", prompt_text: "Optimasi untuk YouTube: 16:9 atau Shorts, hook di awal, CTA di akhir." },
          { label: "Instagram", value: "instagram", prompt_text: "Optimasi Instagram: format persegi atau vertikal, visual kuat, caption pendukung." },
          { label: "TikTok", value: "tiktok", prompt_text: "Optimasi TikTok: vertikal, hook sangat awal, tren atau format viral." },
          { label: "Facebook", value: "facebook", prompt_text: "Optimasi Facebook: bisa lebih panjang, narasi atau cerita yang engaging." },
          { label: "Website", value: "website", prompt_text: "Untuk embed di website: profesional, bisa autoplay, durasi fleksibel." },
        ],
      },
      {
        name: "Tujuan",
        slug: "tujuan",
        options: [
          { label: "Promosi", value: "promosi", prompt_text: "Tujuan promosi: tampilkan keunggulan, ajak tindakan. Persuasi jelas." },
          { label: "Edukasi", value: "edukasi", prompt_text: "Tujuan edukasi: informatif, jelas, mudah dipahami." },
          { label: "Hiburan", value: "hiburan", prompt_text: "Tujuan hiburan: engaging, emosional, atau lucu. Fokus pada kepuasan menonton." },
          { label: "Informasi", value: "informasi", prompt_text: "Tujuan informasi: berita atau penjelasan faktual. Netral dan kredibel." },
          { label: "Inspirasi", value: "inspirasi", prompt_text: "Tujuan inspirasi: motivasi, aspirasi, atau refleksi. Suasana mengangkat." },
        ],
      },
      {
        name: "Suasana Akhir",
        slug: "suasana_akhir",
        options: [
          { label: "Bahagia", value: "bahagia", prompt_text: "Ending bahagia: resolusi positif, karakter mencapai tujuan atau lega." },
          { label: "Menginspirasi", value: "menginspirasi", prompt_text: "Ending menginspirasi: pesan motivasi, penonton merasa terdorong." },
          { label: "Misterius", value: "misterius", prompt_text: "Ending misterius: open-ended, twist, atau pertanyaan yang menggantung." },
          { label: "Netral", value: "netral", prompt_text: "Ending netral: informatif atau ringan tanpa klimaks emosional besar." },
          { label: "Menggugah", value: "menggugah", prompt_text: "Ending menggugah: emosional, memorable, meninggalkan kesan mendalam." },
        ],
      },
    ];

    // Hapus dulu dropdown milik user ini lalu isi ulang (agar selalu 20 kategori default)
    await query("DELETE FROM dropdown_options WHERE category_id IN (SELECT id FROM dropdown_categories WHERE user_id = $1)", [uid]);
    await query("DELETE FROM dropdown_categories WHERE user_id = $1", [uid]);

    await query("ALTER TABLE dropdown_options ADD COLUMN IF NOT EXISTS prompt_text TEXT").catch(() => {});

    for (const cat of dropdowns) {
      const r = await query(
        "INSERT INTO dropdown_categories (user_id, name, slug, active) VALUES ($1, $2, $3, true) RETURNING id",
        [uid, cat.name, cat.slug]
      );
      const catId = r.rows[0].id;
      for (const opt of cat.options) {
        await query(
          "INSERT INTO dropdown_options (category_id, label, value, prompt_text) VALUES ($1, $2, $3, $4)",
          [catId, opt.label, opt.value, opt.prompt_text ?? null]
        );
      }
    }
    console.log("✅ Dropdown: 20 kategori, tiap kategori 5–7 opsi + prompting/parameter (bahasa Indonesia)");

    // ---- PROMPT TEMPLATES ----
    const tplCount = (await query("SELECT count(*) AS c FROM prompt_templates WHERE user_id = $1", [uid])).rows[0].c;
    if (parseInt(tplCount, 10) === 0) {
      await query(
        `INSERT INTO prompt_templates (user_id, template_name, description, prompt_structure) VALUES
          ($1, 'Template Cerita Pendek', 'Untuk video cerita 30-60 detik', '{"intro": true, "scene_length": 8, "style": "narrative"}'),
          ($1, 'Template Iklan Produk', 'Format iklan produk 15-30 detik', '{"hook": true, "product_showcase": true, "cta": true}'),
          ($1, 'Template Dokumenter Mini', 'Dokumenter singkat dengan narasi', '{"establishing_shot": true, "b-roll": true}'),
          ($1, 'Template Musik Visual', 'Visual untuk musik / lyric video', '{"abstract_visuals": true, "sync_beat": true}'),
          ($1, 'Template Edukasi', 'Konten edukasi dengan penjelasan visual', '{"title_card": true, "explanation_scenes": true, "summary": true}')`,
        [uid]
      );
      console.log("✅ Template prompt: 5 template default");
    } else {
      console.log("✅ Template prompt: sudah ada");
    }

    // ---- AI PROVIDERS + KEY ----
    await query("ALTER TABLE ai_providers ADD COLUMN IF NOT EXISTS models TEXT").catch(() => {});
    await query("ALTER TABLE ai_providers ADD COLUMN IF NOT EXISTS default_model TEXT").catch(() => {});

    let geminiId = (
      await query("SELECT id FROM ai_providers WHERE user_id = $1 AND name = 'Google Gemini' LIMIT 1", [uid])
    ).rows[0]?.id;
    if (!geminiId) {
      const r = await query(
        "INSERT INTO ai_providers (user_id, name, api_url, active, models, default_model) VALUES ($1, 'Google Gemini', 'https://generativelanguage.googleapis.com', true, 'gemini-2.5-flash, gemini-2.0-flash, gemini-1.5-flash', 'gemini-2.5-flash') RETURNING id",
        [uid]
      );
      geminiId = r.rows[0].id;
      await query(
        "INSERT INTO ai_api_keys (provider_id, api_key, usage_limit, active) VALUES ($1, 'dummy-key-ganti-dengan-gemini-api-key', 100, true)",
        [geminiId]
      );
      await query(
        "INSERT INTO ai_providers (user_id, name, api_url, active, models, default_model) VALUES ($1, 'OpenAI', 'https://api.openai.com', true, 'gpt-4o, gpt-4o-mini', 'gpt-4o')",
        [uid]
      );
    }
    console.log("✅ AI providers: Google Gemini, OpenAI (dummy key)");

    // ---- CHARACTERS ----
    const charCount = (await query("SELECT count(*) AS c FROM characters WHERE user_id = $1", [uid])).rows[0].c;
    if (parseInt(charCount, 10) === 0) {
      await query(
        `INSERT INTO characters (user_id, name, description_prompt, visual_style, cdn_image_url) VALUES
          ($1, 'Luna', 'Perempuan, rambut hitam panjang, mata cokelat, gaya casual modern. Ekspresi ramah dan percaya diri.', 'Realistik', ''),
          ($1, 'Budi', 'Pria dewasa, rambut pendek rapi, kacamata, kemeja formal. Tampil profesional.', 'Sinematik', ''),
          ($1, 'Siti', 'Perempuan muda, jilbab, senyum hangat. Pakaian modest dan warna pastel.', 'Realistik', ''),
          ($1, 'Alex', 'Karakter anime, rambut biru, mata besar. Gaya modern streetwear.', 'Anime', ''),
          ($1, 'Narator', 'Suara narator tanpa wajah spesifik. Fokus pada gerakan dan lingkungan.', 'Minimalis', '')`,
        [uid]
      );
      console.log("✅ Karakter: 5 karakter default");
    } else {
      console.log("✅ Karakter: sudah ada");
    }

    // ---- PROJECT + SCENES ----
    const projCount = (await query("SELECT count(*) AS c FROM projects WHERE user_id = $1", [uid])).rows[0].c;
    if (parseInt(projCount, 10) === 0) {
      const projRes = await query(
        `INSERT INTO projects (user_id, title, idea_prompt, duration_seconds, scene_count, template_used)
        VALUES ($1, 'Demo: Perkenalan Produk', 'Video perkenalan produk 60 detik. Pembukaan, demonstrasi fitur, penutup CTA.', 60, 8, 'Template Iklan Produk')
        RETURNING id`,
        [uid]
      );
      const projectId = projRes.rows[0].id;
      const scenes = [
        [1, "Opening logo dan tagline", { scene_number: 1, description: "Logo tampil dengan musik upbeat", location: "Studio", camera_movement: "Zoom in", lighting: "Neon", mood: "Energetic", motion_instructions: "Smooth", characters: [], duration_seconds: 8 }],
        [2, "Masalah yang dipecahkan", { scene_number: 2, description: "Seseorang kesulitan dengan tugas", location: "Kantor", camera_movement: "Medium shot", lighting: "Natural", mood: "Frustrated", motion_instructions: "Natural", characters: ["Budi"], duration_seconds: 8 }],
        [3, "Perkenalan solusi", { scene_number: 3, description: "Produk diperkenalkan", location: "Studio", camera_movement: "Orbit", lighting: "Studio", mood: "Curious", motion_instructions: "Slow rotation", characters: [], duration_seconds: 8 }],
        [4, "Demo fitur 1", { scene_number: 4, description: "Demonstrasi fitur utama", location: "Desktop", camera_movement: "Static", lighting: "Screen", mood: "Professional", motion_instructions: "UI animation", characters: [], duration_seconds: 8 }],
        [5, "Demo fitur 2", { scene_number: 5, description: "Fitur kedua", location: "Desktop", camera_movement: "Pan", lighting: "Natural", mood: "Satisfied", motion_instructions: "Smooth", characters: ["Luna"], duration_seconds: 8 }],
        [6, "Testimoni", { scene_number: 6, description: "Pengguna puas", location: "Kantor", camera_movement: "Close-up", lighting: "Soft", mood: "Happy", motion_instructions: "Natural", characters: ["Siti"], duration_seconds: 8 }],
        [7, "Manfaat utama", { scene_number: 7, description: "Teks manfaat dengan ikon", location: "Studio", camera_movement: "Cut", lighting: "Bright", mood: "Confident", motion_instructions: "Text animation", characters: [], duration_seconds: 8 }],
        [8, "CTA penutup", { scene_number: 8, description: "Call to action dan logo", location: "Studio", camera_movement: "Zoom out", lighting: "Neon", mood: "Energetic", motion_instructions: "Smooth end", characters: [], duration_seconds: 8 }],
      ];
      for (const [num, desc, json] of scenes) {
        await query(
          "INSERT INTO scenes (project_id, scene_number, duration_seconds, scene_description, prompt_json) VALUES ($1, $2, 8, $3, $4)",
          [projectId, num, desc, JSON.stringify(json)]
        );
      }
      await query("INSERT INTO project_videos (project_id, video_url, source_type) VALUES ($1, 'https://example.com/demo.mp4', 'cdn')", [
        projectId,
      ]);
      console.log("✅ Proyek demo: 1 proyek dengan 8 adegan + 1 link video");
    } else {
      console.log("✅ Proyek: sudah ada");
    }

    console.log("\n🎉 Seed selesai.");
    console.log("\n📌 Satu akun saja — Login: email " + DEFAULT_EMAIL + " / username " + DEFAULT_USERNAME + " / password " + DEFAULT_PASSWORD);
    console.log("💡 Templates & dropdown sama untuk semua (1 akun). Ganti email/username/password di Pengaturan.\n");
  } catch (err) {
    console.error("❌ Seed error:", err.message);
    throw err;
  }
}

export async function runSeed() {
  return seed();
}

// Jalankan langsung: node server/seed.js
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
