import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, RefreshCw, Save, Upload, Loader2, FileJson, FileText } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [selectedScene, setSelectedScene] = useState<number>(0);
  const [editedJson, setEditedJson] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const lastSavedJson = useRef<string>("");
  const [regenOpen, setRegenOpen] = useState(false);
  const [regenInstruction, setRegenInstruction] = useState("");

  const { data: project } = useQuery({
    queryKey: ["project", id],
    queryFn: () => api.getProject(id!),
  });

  const { data: scenes = [], refetch: refetchScenes } = useQuery({
    queryKey: ["scenes", id],
    queryFn: () => api.getScenes(id!),
  });

  const { data: videos = [] } = useQuery({
    queryKey: ["project_videos", id],
    queryFn: () => api.getProjectVideos(id!),
  });

  const selectedCharacters = Array.isArray((project as any)?.selected_characters) ? ((project as any).selected_characters as any[]) : [];
  const selectedParameters =
    (project as any)?.selected_parameters && typeof (project as any).selected_parameters === "object"
      ? ((project as any).selected_parameters as Record<string, unknown>)
      : {};

  const characterPromptDetails = selectedCharacters.map((c: any) => ({
    id: c.id,
    name: c.name,
    style: c.visual_style || "",
    description_prompt: c.description_prompt || "",
    generated_prompt: c.generated_prompt || "",
    prompt: (c.generated_prompt || c.description_prompt || "").trim(),
  }));

  const injectMetaIntoPromptJson = (promptJson: any) => {
    if (!promptJson || typeof promptJson !== "object" || Array.isArray(promptJson)) return promptJson;
    const out: any = { ...promptJson };

    const existingParams =
      out.parameters && typeof out.parameters === "object" && !Array.isArray(out.parameters) ? out.parameters : {};
    out.parameters = { ...selectedParameters, ...existingParams };

    if (!Array.isArray(out.characters) || out.characters.length === 0 || typeof out.characters[0] === "string") {
      out.characters = characterPromptDetails.map((c) => ({
        id: c.id,
        name: c.name,
        prompt: c.prompt,
        style: c.style,
      }));
    }

    if (!out.character_prompts) {
      out.character_prompts = characterPromptDetails.map((c) => ({
        id: c.id,
        name: c.name,
        prompt: c.prompt,
        style: c.style,
      }));
    }

    return out;
  };

  // Load initial scene JSON
  useEffect(() => {
    if (Array.isArray(scenes) && scenes.length > 0 && selectedScene < scenes.length) {
      const sceneJson = JSON.stringify((scenes[selectedScene] as any).prompt_json, null, 2);
      // Only set if editedJson is empty or we switched scenes (detected by comparing with last saved)
      // Actually simpler: just sync if we are not "dirty".
      // But for simplicity, we just set it on mount or scene switch if local state is empty?
      // No, when switching scenes we must update editedJson.
      // But we need to avoid overwriting user edits if they haven't saved?
      // Autosave handles saving, so we can assume it's safe to switch.
      
      // We'll trust the user selection change logic to handle state update.
    }
  }, [scenes]); 

  // When selectedScene changes, update editedJson
  useEffect(() => {
    if (scenes[selectedScene]) {
      const json = JSON.stringify((scenes[selectedScene] as any).prompt_json, null, 2);
      setEditedJson(json);
      lastSavedJson.current = json;
    }
  }, [selectedScene, scenes]);

  const saveMut = useMutation({
    mutationFn: async (jsonStr: string) => {
      const scene = scenes[selectedScene] as any;
      if (!scene) throw new Error("Adegan tidak ditemukan");
      let parsed;
      try { parsed = JSON.parse(jsonStr); } catch { throw new Error("JSON tidak valid"); }
      await api.updateScene(scene.id, { prompt_json: parsed });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scenes", id] });
      // toast.success("Disimpan"); // Silent save
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Autosave
  useEffect(() => {
    if (!editedJson) return;
    const timer = setTimeout(() => {
      if (editedJson !== lastSavedJson.current) {
        setIsSaving(true);
        saveMut.mutateAsync(editedJson)
          .then(() => {
            lastSavedJson.current = editedJson;
            setIsSaving(false);
          })
          .catch(() => setIsSaving(false));
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [editedJson]);

  const selectScene = (idx: number) => {
    // If unsaved changes? Autosave should handle it.
    // We force update immediately? No, let autosave run or user wait.
    setSelectedScene(idx);
  };

  const regenerateScene = async () => {
    const scene = scenes[selectedScene] as any;
    if (!scene) return;
    setRegenerating(true);
    try {
      const data = await api.aiGenerate({
        type: "regenerate-scene",
        sceneNumber: scene.scene_number,
        sceneDescription: scene.scene_description,
        previousPromptJson: scene.prompt_json,
        instruction: regenInstruction.trim() || undefined,
        blueprint: (project as any)?.idea_prompt || "",
        selected_characters: characterPromptDetails.map((c) => ({
          id: c.id,
          name: c.name,
          style: c.style,
          description_prompt: c.description_prompt,
          generated_prompt: c.generated_prompt,
        })),
        selected_parameters: selectedParameters,
        model: "gemini-2.5-flash",
      });
      if ((data as any).error) throw new Error((data as any).error);
      const newJson = injectMetaIntoPromptJson((data as any).scene);
      const jsonStr = JSON.stringify(newJson, null, 2);
      setEditedJson(jsonStr);
      await api.updateScene(scene.id, { prompt_json: newJson, scene_description: (newJson as any)?.description || scene.scene_description || "" });
      lastSavedJson.current = jsonStr;
      qc.invalidateQueries({ queryKey: ["scenes", id] });
      setRegenInstruction("");
      setRegenOpen(false);
      toast.success("Adegan di-regenerate!");
    } catch (err: any) {
      toast.error(err.message || "Gagal regenerate adegan");
    } finally {
      setRegenerating(false);
    }
  };

  // Export JSON
  const exportJSON = async () => {
    const exportScenes = (Array.isArray(scenes) ? scenes : []).map((s: any) => ({
      ...s,
      prompt_json: injectMetaIntoPromptJson(s.prompt_json),
    }));
    const exportData = {
      project: {
        ...(project as any),
        selected_characters: selectedCharacters,
        selected_parameters: selectedParameters,
      },
      character_prompts: characterPromptDetails.map((c) => ({
        id: c.id,
        name: c.name,
        style: c.style,
        description_prompt: c.description_prompt,
        generated_prompt: c.generated_prompt,
        prompt: c.prompt,
      })),
      scenes: exportScenes,
      videos,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project?.title || "project"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Proyek diekspor sebagai JSON");
  };

  // Export PDF (print-based)
  const exportPDF = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const esc = (s: any) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const charsBlock = characterPromptDetails.length
      ? `<h2>Karakter</h2>${characterPromptDetails
          .map(
            (c) =>
              `<div class="scene"><strong>${esc(c.name)}</strong>${c.style ? `<div class="meta">${esc(c.style)}</div>` : ""}<pre>${esc(
                JSON.stringify(
                  {
                    description_prompt: c.description_prompt || "",
                    generated_prompt: c.generated_prompt || "",
                  },
                  null,
                  2
                )
              )}</pre></div>`
          )
          .join("")}`
      : "";

    const paramsBlock =
      selectedParameters && Object.keys(selectedParameters).length
        ? `<h2>Parameter</h2><pre>${esc(JSON.stringify(selectedParameters, null, 2))}</pre>`
        : "";

    const html = `<!DOCTYPE html><html><head><title>${project?.title}</title><style>
      body{font-family:system-ui;padding:40px;max-width:800px;margin:0 auto}
      h1{font-size:24px}h2{font-size:18px;margin-top:24px}
      .scene{border:1px solid #ddd;padding:16px;margin:8px 0;border-radius:8px}
      pre{background:#f5f5f5;padding:12px;border-radius:4px;font-size:11px;overflow-wrap:break-word;white-space:pre-wrap}
      .meta{color:#666;font-size:13px}
    </style></head><body>
      <h1>${project?.title || "Proyek"}</h1>
      <p class="meta">Durasi: ${project?.duration_seconds}s • ${scenes.length} adegan • ${new Date(project?.created_at || "").toLocaleDateString("id-ID")}</p>
      ${project?.idea_prompt ? `<h2>Ide</h2><p>${esc(project.idea_prompt)}</p>` : ""}
      ${charsBlock}
      ${paramsBlock}
      <h2>Adegan</h2>
      ${scenes
        .map((s: any) => {
          const pj = injectMetaIntoPromptJson(s.prompt_json);
          return `<div class="scene"><strong>Adegan ${esc(s.scene_number)}</strong> (${esc(s.duration_seconds)}s)${
            s.scene_description ? `<p>${esc(s.scene_description)}</p>` : ""
          }<pre>${esc(JSON.stringify(pj, null, 2))}</pre></div>`;
        })
        .join("")}
    </body></html>`;
    w.document.write(html);
    w.document.close();
    w.print();
  };

  // Import JSON
  const importJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data.project || !data.scenes) throw new Error("Format JSON tidak valid");

      const newProject = await api.createProject({
        title: data.project.title + " (Import)",
        idea_prompt: data.project.idea_prompt,
        duration_seconds: data.project.duration_seconds || 60,
        scene_count: data.scenes.length,
        template_used: data.project.template_used,
        selected_characters: Array.isArray(data.project.selected_characters) ? data.project.selected_characters : undefined,
        selected_parameters: data.project.selected_parameters && typeof data.project.selected_parameters === "object" ? data.project.selected_parameters : undefined,
      }) as any;

      for (let i = 0; i < data.scenes.length; i++) {
        const s = data.scenes[i];
        await api.createScene({
          project_id: newProject.id,
          scene_number: s.scene_number ?? i + 1,
          duration_seconds: s.duration_seconds || 8,
          scene_description: s.scene_description || "",
          prompt_json: s.prompt_json,
        });
      }

      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Proyek berhasil diimpor!");
      navigate(`/projects/${newProject.id}`);
    } catch (err: any) {
      toast.error(err.message || "Gagal mengimpor proyek");
    }
    e.target.value = "";
  };

  if (!project) {
    return <div className="page-container text-center py-12 text-muted-foreground">Memuat proyek...</div>;
  }

  return (
    <div className="page-container space-y-4">
      {/* Header */}
      <motion.div className="flex items-center justify-between flex-wrap gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/projects")} className="btn-ghost p-2"><ArrowLeft className="h-4 w-4" /></button>
          <div>
            <h1 className="page-title text-lg">{project.title}</h1>
            <p className="text-xs text-muted-foreground">{project.duration_seconds}s • {scenes.length} adegan</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary text-xs" onClick={exportJSON}><FileJson className="h-3.5 w-3.5" /> JSON</button>
          <button className="btn-secondary text-xs" onClick={exportPDF}><FileText className="h-3.5 w-3.5" /> PDF</button>
          <label className="btn-secondary text-xs cursor-pointer"><Upload className="h-3.5 w-3.5" /> Import<input type="file" accept=".json" onChange={importJSON} className="hidden" /></label>
        </div>
      </motion.div>

      {/* Two-panel workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" style={{ minHeight: "calc(100vh - 220px)" }}>
        {/* Scene list */}
        <motion.div className="lg:col-span-3 space-y-2 overflow-y-auto max-h-[70vh]" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Daftar Adegan</h3>
          {scenes.map((s, i) => (
            <button
              key={s.id}
              onClick={() => selectScene(i)}
              className={`w-full text-left glass-card p-3 transition-all text-sm ${selectedScene === i ? "ring-2 ring-primary border-primary" : "hover:border-muted-foreground/30"}`}
            >
              <div className="font-semibold text-xs">Adegan {s.scene_number}</div>
              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{s.scene_description || "Tanpa deskripsi"}</p>
            </button>
          ))}
        </motion.div>

        {/* Editor */}
        <motion.div className="lg:col-span-9 flex flex-col gap-3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
          {scenes.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <h3 className="text-sm font-semibold">Editor Prompt — Adegan {scenes[selectedScene]?.scene_number}</h3>
                   {isSaving && <span className="text-xs text-muted-foreground flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Saving...</span>}
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn-ghost text-xs"
                    onClick={() => {
                      setRegenInstruction("");
                      setRegenOpen(true);
                    }}
                    disabled={regenerating}
                  >
                    {regenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Regenerate
                  </button>
                  <button className="btn-primary text-xs" onClick={() => saveMut.mutate(editedJson)} disabled={saveMut.isPending || isSaving}>
                    <Save className="h-3.5 w-3.5" /> Simpan
                  </button>
                </div>
              </div>
              <textarea
                className="input-glass w-full flex-1 min-h-[300px] resize-y font-mono text-xs"
                value={editedJson}
                onChange={e => setEditedJson(e.target.value)}
              />
            </>
          ) : (
            <div className="glass-card p-12 text-center text-muted-foreground">
              <p className="text-sm">Proyek ini belum memiliki adegan</p>
            </div>
          )}
        </motion.div>
      </div>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent className="sm:max-w-xl" aria-describedby="regen-desc">
          <DialogHeader>
            <DialogTitle>Regenerate Adegan</DialogTitle>
            <DialogDescription id="regen-desc">
              Tulis instruksi perubahan adegan. Karakter dan parameter proyek tetap dipakai.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <textarea
              className="input-glass w-full h-28 resize-y text-xs font-mono"
              value={regenInstruction}
              onChange={(e) => setRegenInstruction(e.target.value)}
              placeholder="Contoh: Ubah adegan jadi lebih gelap dan tegang, tapi tetap di lokasi yang sama. Jangan ubah parameter."
            />
            <div className="flex gap-2 justify-end">
              <button className="btn-secondary" onClick={() => setRegenOpen(false)} disabled={regenerating}>Batal</button>
              <button className="btn-primary" onClick={regenerateScene} disabled={regenerating}>
                {regenerating ? <><Loader2 className="h-4 w-4 animate-spin" /> Regenerate...</> : "Regenerate"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Videos section */}
      {videos.length > 0 && (
        <motion.div className="space-y-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="text-sm font-semibold">Video</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {videos.map((v: any) => (
              <div key={v.id} className="glass-card p-3">
                {v.source_type === "youtube" ? (
                  <iframe src={v.video_url.replace("watch?v=", "embed/")} className="w-full aspect-video rounded" allowFullScreen />
                ) : (
                  <video src={v.video_url} controls className="w-full rounded" />
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
