import { motion } from "framer-motion";
import { List, Plus, Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function DropdownManager() {
  const qc = useQueryClient();
  const [catOpen, setCatOpen] = useState(false);
  const [optOpen, setOptOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "cat" | "opt"; id: string } | null>(null);
  const [editCatId, setEditCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({ name: "", slug: "" });
  const [optForm, setOptForm] = useState({ label: "", value: "", prompt_text: "", category_id: "" });
  const [editOptId, setEditOptId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["dropdown_categories"],
    queryFn: () => api.getDropdowns(),
  });

  const saveCat = useMutation({
    mutationFn: async () => {
      if (editCatId) {
        await api.updateDropdownCategory(editCatId, { name: catForm.name, slug: catForm.slug });
      } else {
        await api.createDropdownCategory({ name: catForm.name, slug: catForm.slug });
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dropdown_categories"] }); setCatOpen(false); setEditCatId(null); setCatForm({ name: "", slug: "" }); toast.success("Kategori disimpan"); },
    onError: (e: any) => toast.error(e.message),
  });

  const saveOpt = useMutation({
    mutationFn: async () => {
      if (editOptId) {
        await api.updateDropdownOption(editOptId, {
          label: optForm.label,
          value: optForm.value,
          prompt_text: optForm.prompt_text || undefined,
        });
      } else {
        await api.createDropdownOption({
          category_id: optForm.category_id,
          label: optForm.label,
          value: optForm.value,
          prompt_text: optForm.prompt_text || undefined,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dropdown_categories"] });
      setOptOpen(false);
      setEditOptId(null);
      setOptForm({ label: "", value: "", prompt_text: "", category_id: "" });
      toast.success(editOptId ? "Opsi diperbarui" : "Opsi ditambahkan");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (t: { type: "cat" | "opt"; id: string }) => {
      if (t.type === "cat") await api.deleteDropdownCategory(t.id);
      else await api.deleteDropdownOption(t.id);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dropdown_categories"] }); setDeleteTarget(null); toast.success("Dihapus"); },
    onError: (e: any) => toast.error(e.message),
  });

  const openNewCat = () => { setEditCatId(null); setCatForm({ name: "", slug: "" }); setCatOpen(true); };
  const openEditCat = (c: any) => { setEditCatId(c.id); setCatForm({ name: c.name, slug: c.slug }); setCatOpen(true); };
  const openAddOpt = (catId: string) => { setEditOptId(null); setOptForm({ label: "", value: "", prompt_text: "", category_id: catId }); setOptOpen(true); };
  const openEditOpt = (opt: any, catId: string) => { setEditOptId(opt.id); setOptForm({ label: opt.label, value: opt.value, prompt_text: opt.prompt_text || "", category_id: catId }); setOptOpen(true); };

  return (
    <div className="page-container space-y-6">
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1 className="page-title">Pengelola Dropdown</h1>
          <p className="page-subtitle mt-1">Kelola kategori dan opsi dropdown untuk prompt</p>
        </div>
        <button className="btn-primary" onClick={openNewCat}><Plus className="h-4 w-4" /> Kategori Baru</button>
      </motion.div>

      {isLoading ? <div className="text-center py-12 text-muted-foreground text-sm">Memuat...</div> : categories.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <List className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-1">Belum Ada Kategori</h3>
          <button className="btn-secondary mt-4" onClick={openNewCat}><Plus className="h-4 w-4" /> Buat Kategori</button>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat: any, i: number) => (
            <motion.div key={cat.id} className="glass-card overflow-hidden" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
              <div className="flex items-center justify-between p-4 cursor-pointer" onClick={() => setExpanded(expanded === cat.id ? null : cat.id)}>
                <div className="flex items-center gap-3">
                  <List className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">{cat.name}</span>
                  <span className="badge-status bg-muted text-muted-foreground">{cat.slug}</span>
                  <span className="text-xs text-muted-foreground">{cat.dropdown_options?.length || 0} opsi</span>
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-ghost p-1.5 text-xs" onClick={(e) => { e.stopPropagation(); openEditCat(cat); }}><Pencil className="h-3.5 w-3.5" /></button>
                  <button className="btn-ghost p-1.5 text-xs" onClick={(e) => { e.stopPropagation(); openAddOpt(cat.id); }}><Plus className="h-3.5 w-3.5" /></button>
                  <button className="btn-ghost p-1.5 text-xs text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteTarget({ type: "cat", id: cat.id }); }}><Trash2 className="h-3.5 w-3.5" /></button>
                  {expanded === cat.id ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </div>
              </div>
              {expanded === cat.id && cat.dropdown_options && cat.dropdown_options.length > 0 && (
                <div className="border-t border-border px-4 py-3 space-y-2">
                  {cat.dropdown_options.map((opt: any) => (
                    <div key={opt.id} className="flex items-center justify-between text-sm py-1 gap-2">
                      <div className="min-w-0 flex-1">
                        <span>{opt.label} <span className="text-muted-foreground text-xs">({opt.value})</span></span>
                        {opt.prompt_text && <p className="text-xs text-muted-foreground mt-0.5 truncate" title={opt.prompt_text}>{opt.prompt_text}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button className="btn-ghost p-1 text-xs" onClick={() => openEditOpt(opt, cat.id)} title="Edit"><Pencil className="h-3 w-3" /></button>
                        <button className="btn-ghost p-1 text-xs text-destructive" onClick={() => setDeleteTarget({ type: "opt", id: opt.id })}><Trash2 className="h-3 w-3" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Category dialog */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="sm:max-w-md" aria-describedby="dropdown-cat-desc">
          <DialogHeader>
            <DialogTitle>{editCatId ? "Edit Kategori" : "Kategori Baru"}</DialogTitle>
            <DialogDescription id="dropdown-cat-desc" className="sr-only">Form nama dan slug kategori</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div><label className="text-sm font-medium">Nama</label><input className="input-glass w-full mt-1" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} /></div>
            <div><label className="text-sm font-medium">Slug</label><input className="input-glass w-full mt-1" value={catForm.slug} onChange={e => setCatForm({ ...catForm, slug: e.target.value })} placeholder="contoh: lokasi" /></div>
          </div>
          <DialogFooter>
            <button className="btn-secondary" onClick={() => setCatOpen(false)}>Batal</button>
            <button className="btn-primary" onClick={() => saveCat.mutate()} disabled={!catForm.name || !catForm.slug || saveCat.isPending}>{saveCat.isPending ? "Menyimpan..." : "Simpan"}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Option dialog */}
      <Dialog open={optOpen} onOpenChange={(open) => { if (!open) { setEditOptId(null); setOptForm({ label: "", value: "", prompt_text: "", category_id: "" }); } setOptOpen(open); }}>
        <DialogContent className="sm:max-w-md" aria-describedby="dropdown-opt-desc">
          <DialogHeader>
            <DialogTitle>{editOptId ? "Edit Opsi" : "Tambah Opsi"}</DialogTitle>
            <DialogDescription id="dropdown-opt-desc" className="sr-only">Form label, nilai, dan prompting/parameter opsi dropdown</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div><label className="text-sm font-medium">Label</label><input className="input-glass w-full mt-1" value={optForm.label} onChange={e => setOptForm({ ...optForm, label: e.target.value })} placeholder="contoh: Di Gunung" /></div>
            <div><label className="text-sm font-medium">Nilai</label><input className="input-glass w-full mt-1" value={optForm.value} onChange={e => setOptForm({ ...optForm, value: e.target.value })} placeholder="contoh: gunung" /></div>
            <div>
              <label className="text-sm font-medium">Prompting / Parameter</label>
              <p className="text-xs text-muted-foreground mb-1">Teks ini dipakai saat opsi dipilih di Buat Prompt Video (misal: kondisi lokasi, pencahayaan).</p>
              <textarea className="input-glass w-full mt-1 min-h-[80px] resize-y" value={optForm.prompt_text} onChange={e => setOptForm({ ...optForm, prompt_text: e.target.value })} placeholder="contoh: kondisi gunung terang, langit biru, sedikit awan" />
            </div>
            {!editOptId && <input type="hidden" value={optForm.category_id} readOnly />}
          </div>
          <DialogFooter>
            <button className="btn-secondary" onClick={() => setOptOpen(false)}>Batal</button>
            <button className="btn-primary" onClick={() => saveOpt.mutate()} disabled={!optForm.label || !optForm.value || saveOpt.isPending}>{saveOpt.isPending ? "Menyimpan..." : editOptId ? "Simpan" : "Tambah"}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Hapus {deleteTarget?.type === "cat" ? "Kategori" : "Opsi"}?</AlertDialogTitle><AlertDialogDescription>Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={() => deleteTarget && deleteMut.mutate(deleteTarget)}>Hapus</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
