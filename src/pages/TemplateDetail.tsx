import { motion } from "framer-motion";
import { ArrowLeft, Pencil, Trash2, FileText } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState } from "react";

export default function TemplateDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: template, isLoading, error } = useQuery({
    queryKey: ["template", id],
    queryFn: () => api.getTemplate(id!),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteTemplate(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates"] });
      toast.success("Template dihapus");
      navigate("/templates");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  if (!id) {
    navigate("/templates");
    return null;
  }
  if (isLoading || !template) {
    return (
      <div className="page-container">
        <div className="text-center py-12 text-muted-foreground text-sm">{isLoading ? "Memuat..." : "Template tidak ditemukan"}</div>
      </div>
    );
  }
  if (error) {
    toast.error("Gagal memuat template");
    navigate("/templates");
    return null;
  }

  const t = template as { id: string; template_name: string; description?: string; preview_cdn_image?: string; prompt_structure?: unknown };

  return (
    <div className="page-container space-y-6 max-w-4xl">
      <motion.div className="flex items-center justify-between gap-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => navigate("/templates")} className="btn-ghost p-2 shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="page-title truncate">{t.template_name}</h1>
            <p className="page-subtitle mt-0.5">Detail template prompt</p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button type="button" className="btn-secondary" onClick={() => navigate("/templates/" + id + "/edit")}>
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <button type="button" className="btn-ghost text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" /> Hapus
          </button>
        </div>
      </motion.div>

      <motion.div className="glass-card p-6 space-y-6" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        {t.description && (
          <div>
            <label className="text-sm font-medium text-muted-foreground">Deskripsi</label>
            <p className="mt-1 text-sm whitespace-pre-wrap">{t.description}</p>
          </div>
        )}

        {t.preview_cdn_image ? (
          <div>
            <label className="text-sm font-medium text-muted-foreground">Preview</label>
            <div className="mt-1 rounded-lg overflow-hidden bg-muted max-h-80">
              <img src={t.preview_cdn_image} alt={t.template_name} className="w-full h-full object-contain max-h-80" />
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-primary/10 flex items-center justify-center py-12">
            <FileText className="h-12 w-12 text-primary" />
          </div>
        )}

        <div>
          <label className="text-sm font-medium text-muted-foreground">Struktur Prompt (JSON)</label>
          <pre className="mt-1 p-4 rounded-lg bg-muted/80 text-xs font-mono overflow-x-auto max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words border border-border">
            {t.prompt_structure != null
              ? JSON.stringify(t.prompt_structure, null, 2)
              : "—"}
          </pre>
        </div>
      </motion.div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Template?</AlertDialogTitle>
            <AlertDialogDescription>Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMutation.mutate()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
