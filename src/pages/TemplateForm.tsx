import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface TplForm {
  template_name: string;
  description: string;
  preview_cdn_image: string;
  prompt_structure: string;
}

const emptyForm: TplForm = { template_name: "", description: "", preview_cdn_image: "", prompt_structure: "" };

export default function TemplateForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState<TplForm>(emptyForm);

  useQuery({
    queryKey: ["template", id],
    queryFn: async () => {
      if (!id) return null;
      const t = await api.getTemplate(id) as { template_name: string; description?: string; preview_cdn_image?: string; prompt_structure?: unknown };
      setForm({
        template_name: t.template_name,
        description: t.description || "",
        preview_cdn_image: t.preview_cdn_image || "",
        prompt_structure: t.prompt_structure != null ? JSON.stringify(t.prompt_structure, null, 2) : "",
      });
      return t;
    },
    enabled: isEdit,
  });

  const saveMutation = useMutation({
    mutationFn: async (f: TplForm) => {
      const payload = {
        template_name: f.template_name,
        description: f.description || undefined,
        preview_cdn_image: f.preview_cdn_image || undefined,
        prompt_structure: f.prompt_structure ? JSON.parse(f.prompt_structure) : undefined,
      };
      if (isEdit && id) {
        await api.updateTemplate(id, payload);
      } else {
        await api.createTemplate({ ...payload, template_name: f.template_name });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates"] });
      qc.invalidateQueries({ queryKey: ["template", id] });
      toast.success(isEdit ? "Template diperbarui" : "Template dibuat");
      navigate(isEdit && id ? "/templates/" + id : "/templates");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return (
    <div className="page-container space-y-6 max-w-4xl">
      <motion.div className="flex items-center gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button type="button" onClick={() => navigate(isEdit && id ? "/templates/" + id : "/templates")} className="btn-ghost p-2">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? "Edit Template" : "Template Baru"}</h1>
          <p className="page-subtitle mt-0.5">Nama, deskripsi, preview, dan struktur prompt (JSON)</p>
        </div>
      </motion.div>

      <motion.div className="glass-card p-6 space-y-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div>
          <label className="text-sm font-medium">Nama Template *</label>
          <input
            className="input-glass w-full mt-1"
            value={form.template_name}
            onChange={e => setForm({ ...form, template_name: e.target.value })}
            placeholder="Contoh: Sinematik 5 Adegan"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Deskripsi</label>
          <textarea
            className="input-glass w-full mt-1 min-h-[100px] resize-y"
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Penjelasan singkat template"
          />
        </div>
        <div>
          <label className="text-sm font-medium">URL Gambar Preview CDN</label>
          <input
            className="input-glass w-full mt-1"
            value={form.preview_cdn_image}
            onChange={e => setForm({ ...form, preview_cdn_image: e.target.value })}
            placeholder="https://..."
          />
        </div>
        <div>
          <label className="text-sm font-medium">Struktur Prompt (JSON)</label>
          <textarea
            className="input-glass w-full mt-1 min-h-[320px] resize-y font-mono text-xs"
            value={form.prompt_structure}
            onChange={e => setForm({ ...form, prompt_structure: e.target.value })}
            placeholder='{"scene_structure": {...}}'
          />
        </div>
      </motion.div>

      <motion.div className="flex gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <button type="button" className="btn-secondary" onClick={() => navigate(isEdit && id ? "/templates/" + id : "/templates")}>
          Batal
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => saveMutation.mutate(form)}
          disabled={!form.template_name.trim() || saveMutation.isPending}
        >
          {saveMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...</> : <><Save className="h-4 w-4" /> Simpan</>}
        </button>
      </motion.div>
    </div>
  );
}
