import { motion } from "framer-motion";
import { FolderOpen, Film, Search, Clock, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Projects() {
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.getProjects(),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); setDeleteId(null); toast.success("Proyek dihapus"); },
  });

  const filtered = projects.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="page-container space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="page-title">Proyek Saya</h1>
        <p className="page-subtitle mt-1">Riwayat semua proyek prompt video</p>
      </motion.div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari proyek..." className="input-glass w-full pl-10" />
      </div>

      {isLoading ? <div className="text-center py-12 text-muted-foreground text-sm">Memuat...</div> : filtered.length === 0 ? (
        <motion.div className="glass-card p-12 text-center" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-1">Belum Ada Proyek</h3>
          <p className="text-sm text-muted-foreground">Proyek Anda akan muncul di sini</p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p, i) => (
            <motion.div key={p.id} className="glass-card-hover p-4 flex items-center justify-between cursor-pointer" onClick={() => navigate(`/projects/${p.id}`)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Film className="h-5 w-5 text-primary" /></div>
                <div>
                  <h3 className="font-semibold text-sm">{p.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    <span>{p.duration_seconds}s</span>
                    <span>{p.scene_count} adegan</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(p.created_at).toLocaleDateString("id-ID")}</span>
                  </div>
                </div>
              </div>
              <button className="btn-ghost p-1.5 text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteId(p.id); }}><Trash2 className="h-4 w-4" /></button>
            </motion.div>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Hapus Proyek?</AlertDialogTitle><AlertDialogDescription>Semua adegan terkait juga akan dihapus.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={() => deleteId && delMut.mutate(deleteId)}>Hapus</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}