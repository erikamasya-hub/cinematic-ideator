/**
 * Unified AI client: panggil endpoint OpenAI-compatible (one.apprentice.cyou) dari browser.
 * URL dan API key dari env. Tidak ada rotasi kunci.
 */

const UNIFIED_AI_URL =
  (import.meta.env.VITE_UNIFIED_AI_URL as string) || "https://one.apprentice.cyou/api/v1/chat/completions";
const UNIFIED_AI_KEY = (import.meta.env.VITE_UNIFIED_AI_KEY as string) || "";
const DEFAULT_MODEL =
  (import.meta.env.VITE_UNIFIED_AI_MODEL as string) || "gemini-2.5-flash";

type MessagePart = { text: string } | { inlineData: { mimeType: string; data: string } };

/** OpenAI-style message: content can be string or array of parts (text + image_url). */
type OpenAIMessage = { role: "system" | "user" | "assistant"; content: string | OpenAIContentPart[] };
type OpenAIContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } };

function getConfig() {
  if (!UNIFIED_AI_KEY.trim()) throw new Error("VITE_UNIFIED_AI_KEY belum di-set di .env");
  return { url: UNIFIED_AI_URL, key: UNIFIED_AI_KEY.trim(), model: DEFAULT_MODEL };
}

/** Convert legacy parts (text + inlineData) to OpenAI user content. */
function partsToOpenAIContent(parts: MessagePart[]): string | OpenAIContentPart[] {
  const out: OpenAIContentPart[] = [];
  for (const p of parts) {
    if ("text" in p) out.push({ type: "text", text: p.text });
    if ("inlineData" in p) {
      const { mimeType, data } = p.inlineData;
      // Normalize base64: hapus newline/spasi agar API menerima
      const base64 = typeof data === "string" ? data.replace(/\s/g, "") : String(data);
      const url = `data:${mimeType};base64,${base64}`;
      out.push({ type: "image_url", image_url: { url, detail: "low" as const } });
    }
  }
  if (out.length === 1 && out[0].type === "text") return out[0].text;
  return out;
}

/** Non-stream chat completion. */
async function chat(
  messages: OpenAIMessage[],
  opts: { model?: string; signal?: AbortSignal } = {}
): Promise<string> {
  const { url, key, model: defaultModel } = getConfig();
  const model = opts.model || defaultModel;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90_000);
  if (opts.signal) opts.signal.addEventListener("abort", () => controller.abort());

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages }),
    });
    clearTimeout(timeoutId);
    const text = await res.text();
    if (!res.ok) {
      let msg = text;
      try {
        const j = text ? JSON.parse(text) : null;
        msg = j?.error?.message || j?.message || text || `Unified AI error: ${res.status}`;
      } catch {
        void 0;
      }
      throw new Error(msg);
    }
    const data = JSON.parse(text);
    const content = data.choices?.[0]?.message?.content;
    if (content == null) throw new Error("Respons kosong dari Unified AI");
    return typeof content === "string" ? content : String(content);
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Ekspor untuk floating chat: kirim messages, dapat balasan teks. */
export async function sendChat(messages: { role: "system" | "user" | "assistant"; content: string }[], signal?: AbortSignal): Promise<string> {
  return chat(messages as OpenAIMessage[], { signal });
}

/** Stream chat completion; onChunk(accumulatedText) per delta. */
async function chatStream(
  messages: OpenAIMessage[],
  onChunk: (accumulated: string) => void,
  opts: { model?: string; signal?: AbortSignal } = {}
): Promise<string> {
  const { url, key, model: defaultModel } = getConfig();
  const model = opts.model || defaultModel;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120_000);
  if (opts.signal) opts.signal.addEventListener("abort", () => controller.abort());

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages, stream: true }),
    });
    clearTimeout(timeoutId);
    if (!res.ok) {
      const t = await res.text();
      let msg = t;
      try {
        const j = t ? JSON.parse(t) : null;
        msg = j?.error?.message || j?.message || t || `Unified AI error: ${res.status}`;
      } catch {
        void 0;
      }
      throw new Error(msg);
    }
    const reader = res.body?.getReader();
    if (!reader) throw new Error("Stream tidak tersedia");
    const decoder = new TextDecoder();
    let buffer = "";
    let fullText = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const raw = line.startsWith("data: ") ? line.slice(6).trim() : line.trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const data = JSON.parse(raw);
          const delta = data.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) {
            fullText += delta;
            onChunk(fullText);
          }
        } catch {
          // skip invalid JSON
        }
      }
    }
    return fullText;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Ambil JSON dari respons AI untuk karakter. */
function extractCharacterJson(raw: string): string {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return trimmed;
  try {
    const obj = JSON.parse(jsonMatch[0]) as { prompt?: string };
    if (obj && typeof obj.prompt === "string") return JSON.stringify({ prompt: obj.prompt }, null, 2);
    return jsonMatch[0];
  } catch {
    return jsonMatch[0];
  }
}

// --- aiGenerateClient: same types as gemini-client, no keys param ---

export async function aiGenerateClient(
  body: Record<string, unknown>,
  signal?: AbortSignal
): Promise<{ result?: string; scene?: unknown; scenes?: unknown[]; video_instruction?: string }> {
  const type = body.type as string;
  const model = (body.model as string) || DEFAULT_MODEL;

  if (type === "character-analysis") {
    const image = body.image as string;
    const visualStyle = body.visualStyle as string | undefined;
    const descriptionManual = body.descriptionPrompt as string | undefined;
    if (!image) throw new Error("No image provided");
    let mime = "image/png";
    let data = image;
    if (image.startsWith("data:")) {
      const match = image.match(/^data:([^;]+);base64,([\s\S]+)$/);
      if (match) {
        mime = match[1].trim();
        data = match[2].replace(/\s/g, ""); // hapus newline/spasi di base64
      }
    } else {
      data = String(data).replace(/\s/g, "");
    }
    const systemInstruction = `Kamu adalah analis karakter visual profesional untuk AI video generation. Tugasmu: buat deskripsi karakter SANGAT PANJANG dan SANGAT DETAIL dari gambar yang diberikan.

ATURAN PENTING:
1. Keluarkan HANYA satu objek JSON, tanpa kalimat pengantar, tanpa markdown, tanpa heading. Format: {"prompt": "..."}
2. Nilai "prompt" HARUS berisi deskripsi minimal 200–400 kata (atau lebih jika gambar kompleks). Jangan pernah meringkas atau memendekan.
3. Jika user memberikan deskripsi/konteks tambahan, WAJIB gunakan SEMUA elemen yang disebutkan dan KEMBANGKAN lagi—jangan dibuang atau disingkat. Gabungkan dengan apa yang kamu lihat di gambar.
4. Gaya visual (jika disebutkan) harus konsisten di seluruh kalimat: sebutkan berulang dalam konteks wajah, pakaian, pencahayaan, dan suasana.

Deskripsi WAJIB mencakup secara detail:
- WAJAH: bentuk wajah, warna kulit, tekstur, cahaya pada pipi/alis/dagu, kerutan atau ciri khas.
- MATA: bentuk, warna, sorot/cahaya, bulu mata, ekspresi (sedih/tegas/bahagia/netral).
- ALIS: bentuk, ketebalan, ekspresi.
- HIDUNG & BIBIR: bentuk, proporsi, warna bibir, senyum atau ekspresi mulut.
- RAMBUT: warna, tekstur (lurus/ikal/berombak), panjang, gaya (tergerai/diikat/dikepang), highlight/shadow.
- TUBUH & POSTUR: proporsi, pose, bahu/tangan jika terlihat, bahasa tubuh.
- PAKAIAN: jenis kain, warna, motif, potongan, lapisan, aksesori (jam, kalung, gelang, dll.).
- EKSPRESI & SUASANA: emosi yang terpancar, kontak mata dengan kamera, kesan keseluruhan.
- Pencahayaan & LINGKUNGAN: sumber cahaya pada karakter, bayangan, background singkat jika relevan untuk konsistensi video.${visualStyle ? `\nGaya visual yang HARUS diterapkan di seluruh deskripsi: ${visualStyle}.` : ""}${descriptionManual?.trim() ? `\nDeskripsi/keinginan user (WAJIB dijadikan dasar dan dikembangkan, jangan disingkat): ${descriptionManual.trim()}` : ""}

Keluarkan HANYA JSON: {"prompt": "..."}. Tidak ada teks lain sebelum atau sesudah.`;
    const userText = `Buat deskripsi karakter SANGAT DETAIL dan PANJANG (minimal 200 kata) dari gambar ini. Format HANYA: {"prompt": "..."}.${descriptionManual?.trim() ? ` Konteks/deskripsi user (wajib dimasukkan dan dikembangkan): ${descriptionManual.trim()}` : ""}`;
    const userContent = partsToOpenAIContent([
      { text: userText },
      { inlineData: { mimeType: mime, data } },
    ]);
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userContent },
    ];
    const result = await chat(messages, { model, signal });
    return { result: extractCharacterJson(result) };
  }

  if (type === "character-description") {
    const charName = body.name as string | undefined;
    const visualStyle = body.visualStyle as string | undefined;
    const descriptionManual = body.descriptionPrompt as string | undefined;
    const systemInstruction = `Kamu adalah penulis deskripsi karakter profesional untuk AI video generation. Tugasmu: buat deskripsi karakter SANGAT PANJANG dan SANGAT DETAIL berdasarkan nama dan konteks yang diberikan.

ATURAN PENTING:
1. Keluarkan HANYA satu objek JSON, tanpa kalimat pengantar, tanpa markdown. Format: {"prompt": "..."}
2. Nilai "prompt" HARUS berisi deskripsi minimal 200–400 kata (atau lebih jika user memberi deskripsi panjang). Semakin panjang input user, semakin panjang dan detail output yang kamu hasilkan. JANGAN meringkas.
3. Jika user memberikan deskripsi panjang, itu adalah prioritas utama: gunakan SEMUA elemen yang disebutkan, kembangkan tiap poin jadi 2–3 kalimat detail, tambahkan aspek visual yang konsisten (pencahayaan, tekstur, suasana). Jangan buang atau singkat apa pun.
4. Gaya visual (jika disebutkan) harus meresap di seluruh paragraf: wajah, pakaian, rambut, dan lingkungan.

Deskripsi WAJIB mencakup secara detail:
- WAJAH: bentuk wajah, warna kulit, tekstur, ciri khas.
- MATA: bentuk, warna, sorot, bulu mata, ekspresi.
- ALIS, HIDUNG, BIBIR: bentuk dan ekspresi.
- RAMBUT: warna, tekstur, panjang, gaya, highlight.
- TUBUH & POSTUR: proporsi, pose, bahasa tubuh.
- PAKAIAN: bahan, warna, potongan, aksesori (jam, kalung, dll.).
- EKSPRESI & SUASANA: emosi, kesan karakter.
- Pencahayaan & LINGKUNGAN: cahaya pada karakter, bayangan, latar singkat.${visualStyle ? `\nGaya visual yang HARUS konsisten: ${visualStyle}.` : ""}${descriptionManual?.trim() ? `\nDeskripsi user (WAJIB dipakai SEMUA dan dikembangkan, jangan disingkat): ${descriptionManual.trim()}` : ""}

Keluarkan HANYA JSON: {"prompt": "..."}. Tidak ada teks lain sebelum atau sesudah.`;
    const userText = `Karakter: "${charName || "Karakter"}". Buat deskripsi SANGAT DETAIL dan PANJANG (minimal 200 kata). Format HANYA: {"prompt": "..."}.${visualStyle ? ` Gaya visual: ${visualStyle}.` : ""}${descriptionManual?.trim() ? ` Deskripsi user (wajib dimasukkan seluruhnya dan dikembangkan): ${descriptionManual.trim()}` : ""}`;
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userText },
    ];
    const result = await chat(messages, { model, signal });
    return { result: extractCharacterJson(result) };
  }

  if (type === "regenerate-scene") {
    const sceneNumber = body.sceneNumber as number;
    const sceneDescription = body.sceneDescription as string | undefined;
    const blueprint = body.blueprint as string | undefined;
    const systemInstruction = `Kamu adalah pembuat prompt video AI profesional. Buat ulang prompt JSON detail untuk SATU adegan video.
Prompt adegan harus berupa objek JSON dengan field:
- scene_number (number)
- description (string, deskripsi visual detail)
- location (string)
- camera_movement (string)
- lighting (string)
- mood (string)
- motion_instructions (string)
- characters (array of strings)
- duration_seconds (number, selalu 8)
PENTING: Kembalikan HANYA objek JSON valid, tanpa markdown, tanpa penjelasan tambahan.`;
    const userText = `Regenerate prompt untuk Adegan ${sceneNumber}.\nDeskripsi: ${sceneDescription || "Tidak ada"}\nKonteks cerita: ${blueprint || "Tidak ada"}`;
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userText },
    ];
    const content = await chat(messages, { model, signal });
    let scene: unknown;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      scene = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(content);
    } catch {
      scene = {
        scene_number: sceneNumber,
        description: content,
        location: "—",
        camera_movement: "Medium shot",
        lighting: "Natural",
        mood: "Neutral",
        motion_instructions: "Smooth",
        characters: [],
        duration_seconds: 8,
      };
    }
    return { scene };
  }

  if (type === "blueprint") {
    const idea = body.idea as string;
    const sceneCount = body.sceneCount as number;
    const duration = body.duration as number;
    const dropdownDesc = body.dropdownDesc as string;
    const characters = body.characters as Array<{ name: string }> | undefined;
    const charNames = characters?.map((c) => c.name).join(", ") || "Tidak ada karakter spesifik";
    const systemInstruction = `Kamu adalah penulis skenario video AI profesional. Buat blueprint cerita lengkap dalam bahasa Indonesia dan kembalikan HANYA sebagai JSON valid.

ATURAN PENTING:
- Output WAJIB JSON valid. Format: {"title": "...", "theme": "...", "story_summary": "...", "characters": [], "parameters": {}, "scenes_outline": [...]}.
- "characters": Biarkan array kosong [] (akan diisi client).
- "parameters": Biarkan objek kosong {} (akan diisi client).
- "scenes_outline": Array objek adegan ringkas, misal { "scene_number": 1, "summary": "..." }.
- Fokuskan token untuk membuat alur cerita yang kreatif dan menarik.

Blueprint harus mencakup:
1. Judul & Tema
2. Ringkasan cerita
3. Outline ${sceneCount} adegan (durasi total ${duration}s).

Pastikan JSON valid.`;
    const userText = `Ide video: ${idea}\nDurasi: ${duration} detik\nJumlah adegan: ${sceneCount}\nKarakter: ${charNames}\nParameter tambahan: ${dropdownDesc || "Tidak ada"}`;
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userText },
    ];
    const result = await chat(messages, { model, signal });
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    return { result: jsonMatch ? jsonMatch[0] : result };
  }

  if (type === "scenes") {
    const blueprint = body.blueprint as string;
    const sceneCount = body.sceneCount as number;
    const duration = body.duration as number;
    const characters = body.characters as Array<{ name: string; id?: string; description?: string; style?: string; generated_prompt?: string }> | undefined;
    const template = body.template as string | undefined;
    const templateContent = body.templateContent as string | undefined;
    const dropdowns = body.dropdowns as Record<string, string> | undefined;
    const dropdownDesc =
      (body.dropdownDesc as string) ||
      (dropdowns ? Object.entries(dropdowns).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(", ") : "");

    const charBlock = characters?.length
      ? characters
          .map((c) => {
            const desc = (c.generated_prompt || c.description || "").trim();
            const style = (c.style || "").trim();
            return `[Character ID: ${c.id || "N/A"} | Name: ${c.name}]\n${desc}${style ? `\nGaya: ${style}` : ""}`;
          })
          .join("\n\n")
      : "Tidak ada karakter spesifik.";

    const paramLines: string[] = [
      `Durasi target: ${duration} detik`,
      `Jumlah adegan: ${sceneCount}`,
      template ? `Template: ${template}` : "",
      templateContent?.trim() ? `Isi template / struktur: ${templateContent.trim()}` : "",
      dropdownDesc ? `Parameter tambahan: ${dropdownDesc}` : "",
      `Variables Control: { character_id, scene_id, location_id, emotion_state, timestamp${dropdowns ? ", " + Object.keys(dropdowns).join(", ") : ""} }`,
    ].filter(Boolean);

    const longPrompt = [
      "=== BLUEPRINT CERITA ===",
      "",
      blueprint || "(Tidak ada blueprint)",
      "",
      "=== PEMILIHAN KARAKTER (DATABASE) ===",
      "",
      charBlock,
      "",
      "=== PARAMETER VIDEO & KONTROL ===",
      "",
      paramLines.join("\n"),
      "",
      "Buat prompt JSON detail untuk setiap adegan sesuai konteks di atas. Gunakan seluruh informasi blueprint, deskripsi karakter, dan parameter agar prompt adegan konsisten.",
    ].join("\n");

    const systemInstruction = `Kamu adalah pembuat prompt video AI profesional. Tugasmu: Ubah blueprint cerita menjadi rangkaian scene prompt JSON yang SANGAT DETAIL, LENGKAP, dan KONSISTEN—setiap objek adegan WAJIB LENGKAP tanpa potongan.

FORMAT OUTPUT WAJIB OBJEK JSON DENGAN DUA FIELD:
1. "video_instruction" (string): Kalimat perintah di awalan. WAJIB berisi tepat: "Buatlah video dengan judul: [JUDUL]" — ganti [JUDUL] dengan judul dari blueprint (field title). Contoh: "Buatlah video dengan judul: Misteri Tubuh Manusia".
2. "scenes" (array): Array objek adegan. Setiap elemen WAJIB objek JSON LENGKAP dengan SEMUA field di bawah. JANGAN potong, JANGAN hilangkan field, isi semua sampai selesai.

STRUKTUR SETIAP OBJEK ADEGAN (semua field wajib ada dan terisi):
- scene_number (number)
- description (string): Deskripsi visual SANGAT DETAIL. Gabungkan aksi, posisi karakter [X,Y], dan detail lingkungan.
- technical_spec (string): Format: "\${character_name} berkata: [dialog] | Posisi: [x,y] | Scene: [scene_name] | Lokasi: [location_detail] | Emosi: [emotion_value] | Waktu: [timestamp] | Database_ref: [character_id]"
- voiceover (string): Naskah dialog/narasi lengkap.
- text_overlay (string): Teks layar (judul/fakta), boleh string kosong "" jika tidak ada.
- location (string): Detail lokasi (konsisten).
- camera_movement (string)
- lighting (string)
- mood (string)
- motion_instructions (string)
- characters (array of strings): Nama karakter.
- parameters (object): { "character_id": "...", "timestamp": "...", "emotion_state": "..." } + parameter dinamis.
- duration_seconds (number, selalu 8)

INSTRUKSI KONSISTENSI:
- Dialog/Narasi: Jelas, relevan, Bahasa Indonesia natural.
- Posisi Karakter: Spesifik [X,Y] (misal [Left, Foreground], [Center, Midground]).
- Konsistensi Visual: Latar, objek, suasana TETAP SAMA antar adegan di satu lokasi.
- JANGAN potong JSON. Setiap scene_number, description, technical_spec, voiceover, text_overlay, location, camera_movement, lighting, mood, motion_instructions, characters, parameters, duration_seconds harus lengkap.

Kembalikan HANYA satu objek JSON valid: { "video_instruction": "Buatlah video dengan judul: ...", "scenes": [ ... ] }. Tanpa markdown, tanpa teks lain.`;

    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: longPrompt },
    ];
    const content = await chat(messages, { model, signal });
    let scenes: unknown[];
    let video_instruction: string | undefined;
    try {
      const objMatch = content.match(/\{[\s\S]*\}/);
      const parsed = objMatch ? JSON.parse(objMatch[0]) : JSON.parse(content);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.scenes)) {
        video_instruction = typeof parsed.video_instruction === "string" ? parsed.video_instruction.trim() : undefined;
        scenes = parsed.scenes;
      } else if (Array.isArray(parsed)) {
        scenes = parsed;
      } else {
        const arrMatch = content.match(/\[[\s\S]*\]/);
        scenes = arrMatch ? JSON.parse(arrMatch[0]) : [];
      }
    } catch {
      scenes = Array.from({ length: sceneCount }, (_, i) => ({
        scene_number: i + 1,
        description: content.split("\n").filter(Boolean)[i] || `Adegan ${i + 1}`,
        location: "Ditentukan dari blueprint",
        camera_movement: "Medium shot",
        lighting: "Natural",
        mood: "Neutral",
        motion_instructions: "Smooth movement",
        characters: [],
        duration_seconds: 8,
      }));
    }
    return { scenes, video_instruction };
  }

  throw new Error("Invalid type");
}

/** Stream untuk character-analysis / character-description. */
export async function aiGenerateStreamClient(
  body: Record<string, unknown>,
  onChunk: (text: string) => void,
  signal?: AbortSignal
): Promise<{ result: string }> {
  const type = body.type as string;
  const model = (body.model as string) || DEFAULT_MODEL;

  if (type === "character-analysis") {
    const image = body.image as string;
    const visualStyle = body.visualStyle as string | undefined;
    const descriptionManual = body.descriptionPrompt as string | undefined;
    if (!image) throw new Error("No image provided");
    let mime = "image/png";
    let data = image;
    if (image.startsWith("data:")) {
      const match = image.match(/^data:([^;]+);base64,([\s\S]+)$/);
      if (match) {
        mime = match[1].trim();
        data = match[2].replace(/\s/g, ""); // hapus newline/spasi di base64
      }
    } else {
      data = String(data).replace(/\s/g, "");
    }
    const systemInstruction = `Kamu adalah analis karakter visual profesional untuk AI video generation. Tugasmu: buat deskripsi karakter SANGAT PANJANG dan SANGAT DETAIL dari gambar yang diberikan.

ATURAN PENTING:
1. Keluarkan HANYA satu objek JSON, tanpa kalimat pengantar, tanpa markdown, tanpa heading. Format: {"prompt": "..."}
2. Nilai "prompt" HARUS berisi deskripsi minimal 200–400 kata (atau lebih jika gambar kompleks). Jangan pernah meringkas atau memendekan.
3. Jika user memberikan deskripsi/konteks tambahan, WAJIB gunakan SEMUA elemen yang disebutkan dan KEMBANGKAN lagi—jangan dibuang atau disingkat. Gabungkan dengan apa yang kamu lihat di gambar.
4. Gaya visual (jika disebutkan) harus konsisten di seluruh kalimat: sebutkan berulang dalam konteks wajah, pakaian, pencahayaan, dan suasana.

Deskripsi WAJIB mencakup secara detail:
- WAJAH: bentuk wajah, warna kulit, tekstur, cahaya pada pipi/alis/dagu, kerutan atau ciri khas.
- MATA: bentuk, warna, sorot/cahaya, bulu mata, ekspresi (sedih/tegas/bahagia/netral).
- ALIS: bentuk, ketebalan, ekspresi.
- HIDUNG & BIBIR: bentuk, proporsi, warna bibir, senyum atau ekspresi mulut.
- RAMBUT: warna, tekstur (lurus/ikal/berombak), panjang, gaya (tergerai/diikat/dikepang), highlight/shadow.
- TUBUH & POSTUR: proporsi, pose, bahu/tangan jika terlihat, bahasa tubuh.
- PAKAIAN: jenis kain, warna, motif, potongan, lapisan, aksesori (jam, kalung, gelang, dll.).
- EKSPRESI & SUASANA: emosi yang terpancar, kontak mata dengan kamera, kesan keseluruhan.
- Pencahayaan & LINGKUNGAN: sumber cahaya pada karakter, bayangan, background singkat jika relevan untuk konsistensi video.${visualStyle ? `\nGaya visual yang HARUS diterapkan di seluruh deskripsi: ${visualStyle}.` : ""}${descriptionManual?.trim() ? `\nDeskripsi/keinginan user (WAJIB dijadikan dasar dan dikembangkan, jangan disingkat): ${descriptionManual.trim()}` : ""}

Keluarkan HANYA JSON: {"prompt": "..."}. Tidak ada teks lain sebelum atau sesudah.`;
    const userText = `Buat deskripsi karakter SANGAT DETAIL dan PANJANG (minimal 200 kata) dari gambar ini. Format HANYA: {"prompt": "..."}.${descriptionManual?.trim() ? ` Konteks/deskripsi user (wajib dimasukkan dan dikembangkan): ${descriptionManual.trim()}` : ""}`;
    const userContent = partsToOpenAIContent([
      { text: userText },
      { inlineData: { mimeType: mime, data } },
    ]);
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userContent },
    ];
    let rawResult: string;
    try {
      rawResult = await chatStream(messages, (acc) => onChunk(acc), { model, signal });
    } catch {
      rawResult = await chat(messages, { model, signal });
      onChunk(rawResult);
    }
    return { result: extractCharacterJson(rawResult) };
  }

  if (type === "character-description") {
    const charName = body.name as string | undefined;
    const visualStyle = body.visualStyle as string | undefined;
    const descriptionManual = body.descriptionPrompt as string | undefined;
    const systemInstruction = `Kamu adalah penulis deskripsi karakter profesional untuk AI video generation. Tugasmu: buat deskripsi karakter SANGAT PANJANG dan SANGAT DETAIL berdasarkan nama dan konteks yang diberikan.

ATURAN PENTING:
1. Keluarkan HANYA satu objek JSON, tanpa kalimat pengantar, tanpa markdown. Format: {"prompt": "..."}
2. Nilai "prompt" HARUS berisi deskripsi minimal 200–400 kata (atau lebih jika user memberi deskripsi panjang). Semakin panjang input user, semakin panjang dan detail output yang kamu hasilkan. JANGAN meringkas.
3. Jika user memberikan deskripsi panjang, itu adalah prioritas utama: gunakan SEMUA elemen yang disebutkan, kembangkan tiap poin jadi 2–3 kalimat detail, tambahkan aspek visual yang konsisten (pencahayaan, tekstur, suasana). Jangan buang atau singkat apa pun.
4. Gaya visual (jika disebutkan) harus meresap di seluruh paragraf: wajah, pakaian, rambut, dan lingkungan.

Deskripsi WAJIB mencakup secara detail:
- WAJAH: bentuk wajah, warna kulit, tekstur, ciri khas.
- MATA: bentuk, warna, sorot, bulu mata, ekspresi.
- ALIS, HIDUNG, BIBIR: bentuk dan ekspresi.
- RAMBUT: warna, tekstur, panjang, gaya, highlight.
- TUBUH & POSTUR: proporsi, pose, bahasa tubuh.
- PAKAIAN: bahan, warna, potongan, aksesori (jam, kalung, dll.).
- EKSPRESI & SUASANA: emosi, kesan karakter.
- Pencahayaan & LINGKUNGAN: cahaya pada karakter, bayangan, latar singkat.${visualStyle ? `\nGaya visual yang HARUS konsisten: ${visualStyle}.` : ""}${descriptionManual?.trim() ? `\nDeskripsi user (WAJIB dipakai SEMUA dan dikembangkan, jangan disingkat): ${descriptionManual.trim()}` : ""}

Keluarkan HANYA JSON: {"prompt": "..."}. Tidak ada teks lain sebelum atau sesudah.`;
    const userText = `Karakter: "${charName || "Karakter"}". Buat deskripsi SANGAT DETAIL dan PANJANG (minimal 200 kata). Format HANYA: {"prompt": "..."}.${visualStyle ? ` Gaya visual: ${visualStyle}.` : ""}${descriptionManual?.trim() ? ` Deskripsi user (wajib dimasukkan seluruhnya dan dikembangkan): ${descriptionManual.trim()}` : ""}`;
    const messages: OpenAIMessage[] = [
      { role: "system", content: systemInstruction },
      { role: "user", content: userText },
    ];
    let rawResult: string;
    try {
      rawResult = await chatStream(messages, (acc) => onChunk(acc), { model, signal });
    } catch {
      rawResult = await chat(messages, { model, signal });
      onChunk(rawResult);
    }
    return { result: extractCharacterJson(rawResult) };
  }

  throw new Error("Stream hanya untuk character-analysis atau character-description");
}
