import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Upload, Wand2, Loader2, Save, Image, Trash2, Copy, Link as LinkIcon } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

/** Salin teks tanpa Clipboard API (hanya execCommand) agar jalan di semua konteks. */
function copyTextToClipboard(text: string): boolean {
  if (!text || typeof text !== "string") return false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const MAX_IMAGE_DIM = 1024;
const JPEG_QUALITY = 0.82;

/** Kompresi gambar agar payload ke API tidak terlalu besar (banyak gateway batasi ~4–6MB). */
function compressImageForApi(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > MAX_IMAGE_DIM || h > MAX_IMAGE_DIM) {
        if (w > h) {
          h = Math.round((h * MAX_IMAGE_DIM) / w);
          w = MAX_IMAGE_DIM;
        } else {
          w = Math.round((w * MAX_IMAGE_DIM) / h);
          h = MAX_IMAGE_DIM;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      try {
        const out = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        resolve(out);
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error("Gagal memuat gambar"));
    img.src = dataUrl;
  });
}

export default function CharacterCreate() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [visualStyle, setVisualStyle] = useState("");
  const [descriptionPrompt, setDescriptionPrompt] = useState("");
  const [cdnImageUrl, setCdnImageUrl] = useState("");
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [aiResultJson, setAiResultJson] = useState("");

  useQuery({
    queryKey: ["character", id],
    queryFn: async () => {
      if (!id) return null;
      const data = await api.getCharacter(id) as any;
      setName(data.name);
      setVisualStyle(data.visual_style || "");
      setDescriptionPrompt(data.description_prompt || "");
      setCdnImageUrl(data.cdn_image_url || "");
      setAiResultJson(data.generated_prompt || "");
      return data;
    },
    enabled: isEdit,
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ukuran gambar maks 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      let dataUrl = reader.result as string;
      try {
        dataUrl = await compressImageForApi(dataUrl);
      } catch (err) {
        console.warn("Kompresi gambar gagal, pakai asli:", err);
      }
      setPreviewSrc(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleGeneratePrompt = async () => {
    if (!name.trim() && !previewSrc) {
      toast.error("Isi Nama Karakter atau upload gambar");
      return;
    }
    
    setGenerating(true);
    setAiResultJson("");
    
    try {
      const type = previewSrc ? "character-analysis" : "character-description";
      const payload: any = {
        type,
        visualStyle: visualStyle || undefined,
        descriptionPrompt: descriptionPrompt || undefined,
      };
      
      if (previewSrc) payload.image = previewSrc;
      else payload.name = name.trim();

      // Use stream for faster feedback
      const data = await api.aiGenerateStream(payload, (text) => setAiResultJson(text));
      const result = (data as { result?: string })?.result ?? "";
      
      if (result.trim()) {
        setAiResultJson(result.trim());
        toast.success("Prompt berhasil dibuat!");
      } else {
        // Fallback to non-stream if empty
        const fallback = await api.aiGenerate(payload);
        const fbResult = (fallback as { result?: string })?.result ?? "";
        if (fbResult.trim()) {
          setAiResultJson(fbResult.trim());
          toast.success("Prompt berhasil dibuat!");
        } else {
          toast.error("Gagal membuat prompt (kosong)");
        }
      }
    } catch (e: any) {
      const msg = e?.message || "Gagal generate prompt";
      toast.error(msg);
      console.error("AI generate error:", e);
    } finally {
      setGenerating(false);
    }
  };

  const copyPrompt = () => {
    if (!aiResultJson.trim()) return;
    let text: string;
    try {
      const match = aiResultJson.match(/\{[\s\S]*\}/);
      const obj = match ? JSON.parse(match[0]) : null;
      text = obj?.prompt || aiResultJson.trim();
    } catch {
      text = aiResultJson.trim();
    }
    const ok = copyTextToClipboard(text);
    if (ok) toast.success("Disalin!");
    else toast.error("Gagal menyalin");
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Nama karakter harus diisi");
      const payload = {
        name: name.trim(),
        visual_style: visualStyle,
        description_prompt: descriptionPrompt,
        cdn_image_url: cdnImageUrl,
        generated_prompt: aiResultJson.trim() || undefined,
      };
      if (isEdit) await api.updateCharacter(id!, payload);
      else await api.createCharacter({ ...payload, name: name.trim() });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["characters"] });
      toast.success(isEdit ? "Disimpan" : "Dibuat");
      navigate("/characters");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="page-container max-w-5xl mx-auto space-y-4">
      {/* Header Compact */}
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/characters")} className="btn-ghost p-2 rounded-full hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">{isEdit ? "Edit Karakter" : "Karakter Baru"}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary text-sm" onClick={() => navigate("/characters")}>Batal</button>
          <button type="button" className="btn-primary text-sm px-6" onClick={() => saveMut.mutate()} disabled={!name.trim() || saveMut.isPending}>
            {saveMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-2" /> Simpan</>}
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Basic Info & Images (5 cols) */}
        <motion.div className="lg:col-span-5 space-y-4" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          
          {/* Identity Card */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-semibold text-sm flex items-center gap-2 text-primary"><Image className="h-4 w-4" /> Identitas</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Nama Karakter *</label>
                <input className="input-glass w-full text-sm py-2" value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Neo" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Gaya Visual</label>
                <input className="input-glass w-full text-sm py-2" value={visualStyle} onChange={e => setVisualStyle(e.target.value)} placeholder="Cyberpunk, Watercolor, dll." />
              </div>
            </div>
          </div>

          {/* Image Upload / Reference */}
          <div className="glass-card p-5 space-y-4">
             <div className="flex justify-between items-center">
                <h3 className="font-semibold text-sm flex items-center gap-2 text-accent"><Upload className="h-4 w-4" /> Referensi Generate</h3>
                {previewSrc && (
                  <button onClick={() => setPreviewSrc(null)} className="text-xs text-destructive hover:underline">Hapus</button>
                )}
             </div>
             
             <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
             
             {!previewSrc ? (
               <button type="button" onClick={() => fileRef.current?.click()} className="w-full border border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 text-muted-foreground hover:bg-muted/50 transition-colors">
                 <Upload className="h-6 w-6 opacity-50" />
                 <span className="text-xs">Upload gambar referensi (Opsional)</span>
               </button>
             ) : (
               <div className="relative rounded-lg overflow-hidden border border-border bg-black/20">
                 <img src={previewSrc} alt="Preview" className="w-full h-48 object-contain" />
               </div>
             )}
             <p className="text-[10px] text-muted-foreground leading-tight">
               Upload gambar agar AI menganalisis detail fisiknya. Jika kosong, AI akan generate berdasarkan nama & deskripsi saja.
             </p>
          </div>

          {/* CDN URL */}
          <div className="glass-card p-5 space-y-3">
             <h3 className="font-semibold text-sm flex items-center gap-2"><LinkIcon className="h-4 w-4" /> Gambar Final (CDN)</h3>
             <input 
                className="input-glass w-full text-xs" 
                value={cdnImageUrl} 
                onChange={e => setCdnImageUrl(e.target.value)} 
                placeholder="https://..." 
             />
             {cdnImageUrl && (
               <div className="rounded-lg overflow-hidden border border-border bg-muted aspect-video flex items-center justify-center">
                  <img src={cdnImageUrl} alt="CDN" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
               </div>
             )}
          </div>

        </motion.div>

        {/* Right Column: Prompt Engineering (7 cols) */}
        <motion.div className="lg:col-span-7 space-y-4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          
          <div className="glass-card p-5 space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2 text-primary"><Wand2 className="h-4 w-4" /> Prompt Engineering</h3>
              <button 
                type="button" 
                onClick={handleGeneratePrompt} 
                disabled={generating || (!name.trim() && !previewSrc)}
                className="btn-primary py-1.5 px-4 text-xs h-8"
              >
                {generating ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Wand2 className="h-3 w-3 mr-1" />}
                Generate AI
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 flex-1">
              {/* Manual Input */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Deskripsi Manual (Input)</label>
                <textarea
                  className="input-glass w-full h-28 resize-none text-xs font-mono"
                  value={descriptionPrompt}
                  onChange={e => setDescriptionPrompt(e.target.value)}
                  placeholder="Deskripsikan karakter secara manual di sini untuk membantu AI..."
                />
              </div>

              {/* AI Output */}
              <div className="space-y-2 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground">Hasil Prompt AI (JSON)</label>
                  <button onClick={copyPrompt} disabled={!aiResultJson} className="text-xs flex items-center gap-1 text-primary hover:underline disabled:opacity-50">
                    <Copy className="h-3 w-3" /> Salin
                  </button>
                </div>
                <div className="relative flex-1 min-h-[300px]">
                  <textarea
                    className="input-glass w-full h-full resize-none text-xs font-mono p-3 leading-relaxed"
                    value={aiResultJson}
                    onChange={e => setAiResultJson(e.target.value)}
                    placeholder="Hasil generate AI akan muncul di sini..."
                  />
                  {generating && (
                    <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] flex items-center justify-center">
                      <div className="bg-background border border-border px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-xs font-medium animate-pulse">
                        <Wand2 className="h-3 w-3 animate-spin text-primary" />
                        Sedang menulis prompt...
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
