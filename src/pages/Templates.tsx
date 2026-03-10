import { motion } from "framer-motion";
import { FileText, Plus, Pencil, Trash2, Eye } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Templates() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["templates"],
    queryFn: () => api.getTemplates(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteTemplate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates"] });
      setDeleteId(null);
      toast.success("Template dihapus");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return (
    <div className="page-container space-y-6">
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="page-title">Template Prompt</h1>
          <p className="page-subtitle mt-1">Gunakan template untuk mempercepat pembuatan prompt</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => navigate("/templates/new")}>
          <Plus className="h-4 w-4" /> Template Baru
        </button>
      </motion.div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Memuat...</div>
      ) : templates.length === 0 ? (
        <motion.div className="glass-card p-12 text-center" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-1">Belum Ada Template</h3>
          <p className="text-sm text-muted-foreground mb-4">Buat template prompt pertama</p>
          <button type="button" className="btn-secondary" onClick={() => navigate("/templates/new")}>
            <Plus className="h-4 w-4" /> Buat Template
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {(templates as { id: string; template_name: string; description?: string; preview_cdn_image?: string }[]).map((t, i) => (
            <motion.div
              key={t.id}
              className="glass-card-hover p-5 space-y-3"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i }}
            >
              {t.preview_cdn_image ? (
                <div className="h-32 rounded-lg overflow-hidden bg-muted">
                  <img src={t.preview_cdn_image} alt={t.template_name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="h-32 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="h-8 w-8 text-primary" />
                </div>
              )}
              <h3 className="font-semibold text-sm">{t.template_name}</h3>
              {t.description && <p className="text-xs text-muted-foreground line-clamp-2">{t.description}</p>}
              <div className="flex gap-2 flex-wrap">
                <button type="button" className="btn-ghost text-xs px-2 py-1" onClick={() => navigate("/templates/" + t.id)}>
                  <Eye className="h-3 w-3" /> Detail
                </button>
                <button type="button" className="btn-ghost text-xs px-2 py-1" onClick={() => navigate("/templates/" + t.id + "/edit")}>
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button type="button" className="btn-ghost text-xs px-2 py-1 text-destructive" onClick={() => setDeleteId(t.id)}>
                  <Trash2 className="h-3 w-3" /> Hapus
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Template?</AlertDialogTitle>
            <AlertDialogDescription>Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
