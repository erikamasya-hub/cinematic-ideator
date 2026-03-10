import { motion } from "framer-motion";
import { Settings as SettingsIcon, User, Database, LogOut, Lock } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { user, signOut, refreshUser } = useAuth();

  const [editEmail, setEditEmail] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setEditEmail(user?.email || "");
    setEditUsername(user?.username || "");
  }, [user?.email, user?.username]);

  const saveProfile = async () => {
    if (!editEmail.trim()) {
      toast.error("Email wajib diisi");
      return;
    }
    setSavingProfile(true);
    try {
      await api.updateMe({ email: editEmail.trim(), username: editUsername.trim() || undefined });
      toast.success("Profil disimpan");
      refreshUser();
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan profil");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async () => {
    if (newPassword.length < 6) {
      toast.error("Kata sandi baru minimal 6 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Kata sandi baru dan konfirmasi tidak sama");
      return;
    }
    if (!currentPassword) {
      toast.error("Masukkan kata sandi saat ini");
      return;
    }
    setSavingPassword(true);
    try {
      await api.updateMe({ new_password: newPassword, current_password: currentPassword });
      toast.success("Kata sandi diperbarui");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Gagal mengganti kata sandi");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page-container space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="page-title">Pengaturan</h1>
        <p className="page-subtitle mt-1">Konfigurasi aplikasi dan satu akun</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="flex items-center gap-3"><User className="h-5 w-5 text-primary" /><h3 className="font-semibold">Profil (Email & Username)</h3></div>
          <p className="text-xs text-muted-foreground">Satu akun saja. Ubah email dan username di sini.</p>
          <div>
            <label className="text-xs text-muted-foreground">Email</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="input-glass w-full mt-1"
              placeholder="email@contoh.com"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Username</label>
            <input
              type="text"
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              className="input-glass w-full mt-1"
              placeholder="nama_pengguna"
            />
          </div>
          <button className="btn-primary" onClick={saveProfile} disabled={savingProfile}>
            {savingProfile ? "Menyimpan..." : "Simpan Profil"}
          </button>
        </motion.div>

        <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="flex items-center gap-3"><Lock className="h-5 w-5 text-primary" /><h3 className="font-semibold">Ganti Kata Sandi</h3></div>
          <div>
            <label className="text-xs text-muted-foreground">Kata sandi saat ini</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-glass w-full mt-1"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Kata sandi baru (min. 6)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-glass w-full mt-1"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Konfirmasi kata sandi baru</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-glass w-full mt-1"
              placeholder="••••••••"
            />
          </div>
          <button className="btn-primary" onClick={savePassword} disabled={savingPassword}>
            {savingPassword ? "Menyimpan..." : "Ganti Kata Sandi"}
          </button>
        </motion.div>

        <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center gap-3"><SettingsIcon className="h-5 w-5 text-primary" /><h3 className="font-semibold">Tampilan</h3></div>
          <div className="flex items-center justify-between"><span className="text-sm">Tema</span><ThemeToggle /></div>
        </motion.div>

        <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center gap-3"><Database className="h-5 w-5 text-primary" /><h3 className="font-semibold">Basis Data</h3></div>
          <p className="text-xs text-muted-foreground">Neon PostgreSQL. Templates & dropdown sama untuk satu akun.</p>
          <div className="badge-status bg-success/10 text-success">Terhubung</div>
        </motion.div>

        <motion.div className="glass-card p-6 space-y-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <div className="flex items-center gap-3"><LogOut className="h-5 w-5 text-destructive" /><h3 className="font-semibold">Sesi</h3></div>
          <button className="btn-ghost text-sm text-destructive" onClick={signOut}>Keluar dari Akun</button>
        </motion.div>
      </div>
    </div>
  );
}
