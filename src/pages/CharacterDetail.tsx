import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Edit, Trash2, Image as ImageIcon, Copy } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { copyToClipboard } from "@/lib/clipboard";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function CharacterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: character, isLoading } = useQuery({
    queryKey: ["character", id],
    queryFn: () => api.getCharacter(id!),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteCharacter(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["characters"] });
      toast.success("Karakter dihapus");
      navigate("/characters");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const copyPrompt = (text: string) => {
    if (!text) return;
    copyToClipboard(text).then((ok) => {
      if (ok) toast.success("Disalin!");
      else toast.error("Gagal menyalin");
    });
  };

  if (isLoading) return <div className="page-container text-center py-12 text-muted-foreground">Memuat...</div>;
  if (!character) return <div className="page-container text-center py-12 text-muted-foreground">Karakter tidak ditemukan</div>;

  const c = character as any;

  return (
    <div className="page-container space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/characters")} className="btn-ghost p-2 rounded-full hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
            <p className="text-sm text-muted-foreground">Detail Karakter & Prompt</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-sm" onClick={() => navigate(`/characters/${id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" /> Edit
          </button>
          <button className="btn-ghost text-destructive hover:bg-destructive/10 text-sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4 mr-2" /> Hapus
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Image & Basic Info */}
        <motion.div className="md:col-span-1 space-y-6" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <div className="glass-card overflow-hidden rounded-xl bg-muted/20">
            {c.cdn_image_url ? (
              <img src={c.cdn_image_url} alt={c.name} className="w-full h-auto object-cover max-h-[400px]" />
            ) : (
              <div className="aspect-square flex items-center justify-center bg-muted/30 text-muted-foreground">
                <div className="text-center p-6">
                  <ImageIcon className="h-16 w-16 mx-auto mb-2 opacity-20" />
                  <span className="text-xs">Tidak ada gambar</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="glass-card p-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Gaya Visual</label>
              <p className="font-medium mt-1">{c.visual_style || "—"}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dibuat Pada</label>
              <p className="text-sm mt-1 text-muted-foreground">{new Date(c.created_at || Date.now()).toLocaleDateString("id-ID", { dateStyle: "long" })}</p>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Prompts */}
        <motion.div className="md:col-span-2 space-y-6" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          
          {/* Manual Description */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                Deskripsi Prompt (Manual)
              </h3>
              <button onClick={() => copyPrompt(c.description_prompt)} className="btn-ghost p-1.5 text-xs text-muted-foreground hover:text-foreground">
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-muted/30 p-4 rounded-lg border border-border/50">
              <p className="text-sm whitespace-pre-wrap leading-relaxed text-muted-foreground">
                {c.description_prompt || "Tidak ada deskripsi manual."}
              </p>
            </div>
          </div>

          {/* AI Generated Prompt */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                Prompting AI (Generated)
              </h3>
              <button onClick={() => copyPrompt(c.generated_prompt)} className="btn-ghost p-1.5 text-xs text-muted-foreground hover:text-foreground">
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-muted/30 p-4 rounded-lg border border-border/50">
              <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto text-muted-foreground">
                {c.generated_prompt || "Belum ada prompt hasil AI."}
              </pre>
            </div>
          </div>

        </motion.div>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Karakter?</AlertDialogTitle>
            <AlertDialogDescription>Tindakan ini tidak dapat dibatalkan. Karakter ini akan dihapus permanen dari database.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMutation.mutate()} className="bg-destructive hover:bg-destructive/90">Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
