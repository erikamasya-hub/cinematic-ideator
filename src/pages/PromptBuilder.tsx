import { useState } from "react";
import { motion } from "framer-motion";
import { Wand2, Clock, Film, Users, FileText, Play, Loader2, Copy, Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { copyToClipboard } from "@/lib/clipboard";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const durations = [
  { label: "16 detik", value: 16, scenes: 2 },
  { label: "30 detik", value: 30, scenes: 4 },
  { label: "60 detik", value: 60, scenes: 8 },
  { label: "120 detik", value: 120, scenes: 15 },
];

type Step = "idea" | "blueprint" | "scenes";

export default function PromptBuilder() {
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>("idea");
  const [idea, setIdea] = useState("");
  const [selectedDuration, setSelectedDuration] = useState<number | null>(null);
  const [blueprint, setBlueprint] = useState("");
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [dropdownSelections, setDropdownSelections] = useState<Record<string, string>>({});
  const [characterModalOpen, setCharacterModalOpen] = useState(false);
  const [generatedScenes, setGeneratedScenes] = useState<any[]>([]);
  const [generatedVideoInstruction, setGeneratedVideoInstruction] = useState<string>("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const selectedDur = durations.find((d) => d.value === selectedDuration);

  const { data: characters = [] } = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.getCharacters(),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["dropdown_categories"],
    queryFn: () => api.getDropdowns(),
  });
  const activeCategories = (categories as any[]).filter((c) => c.active !== false);

  /** Teks parameter tambahan untuk AI: setiap opsi terpilih + prompting-nya (jika ada). */
  function buildDropdownDesc(): string {
    if (!dropdownSelections || activeCategories.length === 0) return "";
    const parts: string[] = [];
    for (const cat of activeCategories) {
      const val = dropdownSelections[cat.slug];
      if (!val) continue;
      const opt = (cat.dropdown_options || []).find((o: any) => o.value === val);
      if (!opt) {
        parts.push(`${cat.name}: ${val}`);
        continue;
      }
      const promptPart = opt.prompt_text?.trim() ? `. Detail: ${opt.prompt_text.trim()}` : "";
      parts.push(`${cat.name}: ${opt.label}${promptPart}`);
    }
    return parts.join(". ");
  }

  // Generate Blueprint
  const blueprintMut = useMutation({
    mutationFn: async () => {
      const sceneCount = selectedDur?.scenes || 8;
      const charDetails = (characters as any[]).filter((c) => selectedChars.includes(c.id));
      const dropdownDesc = buildDropdownDesc();
      const data = await api.aiGenerate({
        type: "blueprint",
        idea,
        sceneCount,
        duration: selectedDuration,
        dropdowns: dropdownSelections,
        dropdownDesc,
        characters: charDetails.map((c) => ({
          name: c.name,
          description_prompt: c.description_prompt,
          generated_prompt: c.generated_prompt,
        })),
      });
      return (data as any).result;
    },
    onSuccess: (result) => {
      // Parse the lightweight AI JSON
      let json;
      try {
        json = typeof result === "string" ? JSON.parse(result) : result;
      } catch {
        json = { title: "Draft", theme: "", story_summary: result, scenes_outline: [] };
      }

      // Inject Client-side Data (Characters & Parameters)
      // This saves massive token costs by not making AI generate it
      const charDetails = (characters as any[]).filter((c) => selectedChars.includes(c.id));
      
      json.characters = charDetails.map(c => ({
        id: c.id,
        name: c.name,
        description: c.generated_prompt || c.description_prompt || "",
        style: c.visual_style || ""
      }));
      
      json.parameters = dropdownSelections;

      setBlueprint(JSON.stringify(json, null, 2));
      setStep("blueprint");
      toast.success("Blueprint dibuat!");
    },
    onError: (e: any) => toast.error(e.message || "Gagal membuat blueprint"),
  });

  // Generate Scene Prompts
  const scenesMut = useMutation({
    mutationFn: async () => {
      const sceneCount = selectedDur?.scenes || 8;
      const charDetails = (characters as any[]).filter((c) => selectedChars.includes(c.id));
      
      const data = await api.aiGenerate({
        type: "scenes",
        blueprint,
        sceneCount,
        duration: selectedDuration,
        characters: charDetails.map((c) => ({
          name: c.name,
          description: c.description_prompt,
          style: c.visual_style,
          generated_prompt: c.generated_prompt,
          id: c.id,
        })),
        dropdowns: dropdownSelections,
        dropdownDesc: buildDropdownDesc(),
      });
      return data as { scenes?: any[]; video_instruction?: string };
    },
    onSuccess: async (data) => {
      const scenes = Array.isArray(data?.scenes) ? data.scenes : [];
      const videoInstruction = typeof data?.video_instruction === "string" ? data.video_instruction.trim() : "";
      setGeneratedVideoInstruction(videoInstruction);

      // Inject Client-side Data into Scenes
      const charDetails = (characters as any[]).filter((c) => selectedChars.includes(c.id));
      
      const enrichedScenes = scenes.map((scene: any) => ({
        ...scene,
        characters: charDetails.map(c => ({
          id: c.id,
          name: c.name,
          prompt: c.generated_prompt || c.description_prompt || "",
          style: c.visual_style || ""
        })),
        parameters: dropdownSelections
      }));

      setGeneratedScenes(enrichedScenes);
      setStep("scenes");

      let projectTitle = idea.slice(0, 80);
      try {
        const bp = JSON.parse(blueprint);
        if (bp && typeof bp.title === "string" && bp.title.trim()) {
          projectTitle = bp.title.trim();
        }
      } catch {
        void 0;
      }

      const newProject = await api.createProject({
        title: projectTitle,
        idea_prompt: idea,
        duration_seconds: selectedDuration || 60,
        scene_count: enrichedScenes.length,
        selected_characters: charDetails,
        selected_parameters: dropdownSelections,
      }) as any;

      if (newProject?.id) {
        for (let i = 0; i < enrichedScenes.length; i++) {
          const s = enrichedScenes[i];
          await api.createScene({
            project_id: newProject.id,
            scene_number: i + 1,
            duration_seconds: 8,
            scene_description: (s as any).description || "",
            prompt_json: s,
          });
        }
        qc.invalidateQueries({ queryKey: ["projects"] });
        toast.success("Prompt adegan dibuat dan disimpan!");
      } else {
        toast.success("Prompt adegan dibuat (gagal simpan otomatis)");
      }
    },
    onError: (e: any) => toast.error(e.message || "Gagal membuat prompt adegan"),
  });

  const copyPrompt = async (json: any, idx: number) => {
    if (!json) return;
    try {
      const text = typeof json === "string" ? json : JSON.stringify(json, null, 2);
      const ok = await copyToClipboard(text);
      if (ok) {
        setCopiedIdx(idx);
        setTimeout(() => setCopiedIdx(null), 2000);
        toast.success("Prompt disalin!");
      } else {
        toast.error("Gagal menyalin");
      }
    } catch (e) {
      console.error("Copy failed", e);
      toast.error("Gagal menyalin");
    }
  };

  const copyAll = async () => {
    if (!generatedScenes?.length) return;
    try {
      const jsonStr = JSON.stringify(generatedScenes, null, 2);
      const text = generatedVideoInstruction
        ? `${generatedVideoInstruction}\n\n${jsonStr}`
        : jsonStr;
      const ok = await copyToClipboard(text);
      if (ok) toast.success("Semua prompt disalin!");
      else toast.error("Gagal menyalin semua");
    } catch (e) {
      console.error("Copy all failed", e);
      toast.error("Gagal menyalin semua");
    }
  };

  return (
    <div className="page-container space-y-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="page-title">Buat Prompt Video</h1>
        <p className="page-subtitle mt-1">Ubah ide sederhana menjadi rangkaian prompt video AI detail</p>
      </motion.div>

      {/* Step indicators */}
      <div className="flex items-center gap-2 text-xs">
        {(["idea", "blueprint", "scenes"] as Step[]).map((s, i) => (
          <div key={s} className={`flex items-center gap-1 ${step === s ? "text-primary font-semibold" : "text-muted-foreground"}`}>
            <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs ${step === s ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{i + 1}</span>
            <span className="hidden sm:inline">{s === "idea" ? "Ide" : s === "blueprint" ? "Blueprint" : "Adegan"}</span>
            {i < 2 && <span className="text-border mx-1">→</span>}
          </div>
        ))}
      </div>

      {/* Step: Idea */}
      {step === "idea" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <label className="flex items-center gap-2 text-sm font-semibold"><Wand2 className="h-4 w-4 text-primary" /> Ide Video</label>
              <textarea value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Deskripsikan ide video Anda..." className="input-glass w-full h-32 resize-none" />
            </motion.div>

            <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <label className="flex items-center gap-2 text-sm font-semibold"><Clock className="h-4 w-4 text-primary" /> Durasi Video</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {durations.map((d) => (
                  <button key={d.value} onClick={() => setSelectedDuration(d.value)}
                    className={`glass-card p-4 text-center transition-all ${selectedDuration === d.value ? "ring-2 ring-primary border-primary" : "hover:border-muted-foreground/30"}`}>
                    <div className="text-lg font-bold">{d.label}</div>
                    <div className="text-xs text-muted-foreground">{d.scenes} adegan</div>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Pilih Karakter - modal dengan gambar */}
            <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
              <label className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-accent" /> Karakter</label>
              <p className="text-xs text-muted-foreground">Pilih karakter yang akan dipakai di cerita. Prompting karakter akan disertakan di blueprint.</p>
              <button type="button" onClick={() => setCharacterModalOpen(true)} className="btn-secondary inline-flex items-center gap-2">
                <Users className="h-4 w-4" /> Pilih Karakter
                {selectedChars.length > 0 && <span className="badge-status bg-primary text-primary-foreground">{selectedChars.length} dipilih</span>}
              </button>
            </motion.div>

            {/* Dropdown parameters - integrated into idea step */}
            {categories.length > 0 && (
              <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <label className="flex items-center gap-2 text-sm font-semibold"><Film className="h-4 w-4 text-info" /> Parameter Tambahan</label>
                <p className="text-xs text-muted-foreground">Parameter ini akan digunakan sebagai konteks saat AI membuat blueprint.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeCategories.map((cat: any) => (
                    <div key={cat.id}>
                      <label className="text-xs font-medium text-muted-foreground block mb-1">{cat.name}</label>
                      <select className="input-glass w-full text-sm" value={dropdownSelections[cat.slug] || ""} onChange={e => setDropdownSelections(prev => ({ ...prev, [cat.slug]: e.target.value }))}>
                        <option value="">Pilih...</option>
                        {cat.dropdown_options?.map((opt: any) => <option key={opt.id} value={opt.value}>{opt.label}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            <button disabled={!idea || !selectedDuration || blueprintMut.isPending} onClick={() => blueprintMut.mutate()}
              className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed">
              {blueprintMut.isPending ? <><Loader2 className="h-5 w-5 animate-spin" /> Membuat Blueprint...</> : <><Play className="h-5 w-5" /> Generate Blueprint</>}
            </button>
          </div>

          <div className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-semibold text-sm">Ringkasan</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Durasi</span><span className="font-medium">{selectedDur?.label || "—"}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Adegan</span><span className="font-medium">{selectedDur?.scenes || "—"}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step: Blueprint */}
      {step === "blueprint" && (
        <div className="space-y-6">
          <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <label className="flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4 text-primary" /> Blueprint Cerita (JSON)</label>
            <p className="text-xs text-muted-foreground">Blueprint ini berisi struktur cerita, karakter, dan parameter dalam format JSON. Edit jika perlu.</p>
            <textarea value={blueprint} onChange={(e) => setBlueprint(e.target.value)} className="input-glass w-full h-[500px] resize-y font-mono text-xs" />
          </motion.div>
          <div className="flex gap-3">
            <button className="btn-secondary" onClick={() => setStep("idea")}>← Kembali</button>
            <button className="btn-primary w-full py-3.5" disabled={scenesMut.isPending} onClick={() => scenesMut.mutate()}>
              {scenesMut.isPending ? <><Loader2 className="h-5 w-5 animate-spin" /> Membuat Prompt...</> : <><Play className="h-5 w-5" /> Generate Prompt Scene</>}
            </button>
          </div>
        </div>
      )}

      {/* Step: Configure - Removed */}
      
      {/* Step: Scenes */}
      {step === "scenes" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Hasil Prompt ({generatedScenes.length} adegan)</h2>
            <button className="btn-secondary text-xs" onClick={copyAll}><Copy className="h-3 w-3" /> Salin Semua</button>
          </div>
          {generatedVideoInstruction && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
              <span className="font-medium text-primary">{generatedVideoInstruction}</span>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {generatedScenes.map((scene, i) => (
              <motion.div key={i} className="glass-card p-4 space-y-2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Adegan {i + 1}</span>
                  <button className="btn-ghost p-1.5 text-xs" onClick={() => copyPrompt(scene, i)}>
                    {copiedIdx === i ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <pre className="text-xs bg-muted/50 p-3 rounded overflow-auto max-h-60 font-mono">{JSON.stringify(scene, null, 2)}</pre>
              </motion.div>
            ))}
          </div>
          <button className="btn-secondary" onClick={() => { setStep("idea"); setGeneratedScenes([]); setGeneratedVideoInstruction(""); setBlueprint(""); }}>← Buat Prompt Baru</button>
        </div>
      )}

      {/* Modal Pilih Karakter - gambar & nama */}
      <Dialog open={characterModalOpen} onOpenChange={setCharacterModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-hidden flex flex-col" aria-describedby="promptbuilder-char-desc">
          <DialogHeader>
            <DialogTitle>Pilih Karakter</DialogTitle>
            <DialogDescription id="promptbuilder-char-desc">Klik kartu untuk memilih/batalkan. Prompting karakter akan dipakai di blueprint.</DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 -mx-1 pr-1">
            {characters.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">Belum ada karakter. Buat di halaman Karakter.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(characters as any[]).map((c: any) => {
                  const selected = selectedChars.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedChars(prev => prev.includes(c.id) ? prev.filter(x => x !== c.id) : [...prev, c.id])}
                      className={`rounded-xl border-2 overflow-hidden text-left transition-all ${selected ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-muted-foreground/50"}`}
                    >
                      <div className="aspect-square bg-muted relative">
                        {c.cdn_image_url ? (
                          <img src={c.cdn_image_url} alt={c.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Users className="h-10 w-10" /></div>
                        )}
                        {selected && <div className="absolute inset-0 bg-primary/20 flex items-center justify-center"><Check className="h-8 w-8 text-primary" /></div>}
                      </div>
                      <div className="p-2">
                        <div className="font-medium text-sm truncate">{c.name}</div>
                        {(c.generated_prompt || c.description_prompt) && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{(c.generated_prompt || c.description_prompt || "").slice(0, 60)}…</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
