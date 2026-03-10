import { motion } from "framer-motion";
import { Users, Plus, Pencil, Trash2, Image, Eye } from "lucide-react";
import { useState } from "react";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Characters() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: characters = [], isLoading } = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.getCharacters(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteCharacter(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["characters"] });
      setDeleteId(null);
      toast.success("Karakter dihapus");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="page-container space-y-6">
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="page-title">Studio Karakter</h1>
          <p className="page-subtitle mt-1">Buat dan kelola karakter konsisten untuk video AI</p>
        </div>
        <button className="btn-primary" onClick={() => navigate("/characters/new")}>
          <Plus className="h-4 w-4" /> Karakter Baru
        </button>
      </motion.div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Memuat...</div>
      ) : characters.length === 0 ? (
        <motion.div className="glass-card p-12 text-center" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-1">Belum Ada Karakter</h3>
          <p className="text-sm text-muted-foreground mb-4">Buat karakter pertama Anda</p>
          <button className="btn-secondary" onClick={() => navigate("/characters/new")}>
            <Plus className="h-4 w-4" /> Buat Karakter
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map((c: any, i: number) => (
            <motion.div 
              key={c.id} 
              className="glass-card-hover p-4 space-y-3 cursor-pointer group"
              initial={{ opacity: 0, y: 16 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: 0.05 * i }}
              onClick={() => navigate(`/characters/${c.id}`)}
            >
              {c.cdn_image_url ? (
                <div className="aspect-square rounded-lg overflow-hidden bg-muted relative">
                  <img src={c.cdn_image_url} alt={c.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                </div>
              ) : (
                <div className="aspect-square rounded-lg bg-primary/10 flex items-center justify-center">
                  <Image className="h-10 w-10 text-primary opacity-50" />
                </div>
              )}
              
              <div>
                <h3 className="font-semibold text-sm truncate">{c.name}</h3>
                <p className="text-xs text-muted-foreground truncate">{c.visual_style || "Tanpa gaya visual"}</p>
              </div>

              <div className="flex gap-2 pt-1 border-t border-border/50" onClick={(e) => e.stopPropagation()}>
                <button className="btn-ghost text-xs flex-1 h-8" onClick={() => navigate(`/characters/${c.id}`)}>
                  <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                </button>
                <button className="btn-ghost text-xs flex-1 h-8" onClick={() => navigate(`/characters/${c.id}/edit`)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                </button>
                <button className="btn-ghost text-xs h-8 text-destructive hover:bg-destructive/10 px-2" onClick={() => setDeleteId(c.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Karakter?</AlertDialogTitle>
            <AlertDialogDescription>Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
