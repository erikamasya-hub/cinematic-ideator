import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Wand2, Mail, Lock, ArrowRight, UserPlus, User, Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const isDev = import.meta.env.DEV;

export default function Login() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const { signIn, signUp, hasAccount, loading: authLoading, devQuickLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (hasAccount === false) setIsSignUp(true);
  }, [hasAccount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        const uname = (username || email.split("@")[0] || "user").trim();
        if (!email.trim()) {
          toast.error("Email wajib diisi.");
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          toast.error("Kata sandi minimal 6 karakter.");
          setLoading(false);
          return;
        }
        await signUp(email.trim(), uname, password);
        toast.success("Akun dibuat! Anda sudah masuk.");
        navigate("/", { replace: true });
      } else {
        if (!loginId.trim()) {
          toast.error("Email atau username wajib diisi.");
          setLoading(false);
          return;
        }
        if (!password) {
          toast.error("Kata sandi wajib.");
          setLoading(false);
          return;
        }
        await signIn(loginId.trim(), password);
        toast.success("Berhasil masuk!");
        navigate("/", { replace: true });
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal masuk");
    } finally {
      setLoading(false);
    }
  };

  const handleDevQuickLogin = async () => {
    if (!isDev) return;
    setLoading(true);
    try {
      await devQuickLogin();
      toast.success("Login cepat (dev) berhasil!");
      navigate("/", { replace: true });
    } catch (err: any) {
      toast.error(err.message || "Login cepat gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        className="w-full max-w-md space-y-8"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-primary flex items-center justify-center mb-4">
            <Wand2 className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Studio Prompt Video AI</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {hasAccount === false ? "Buat satu akun untuk mulai" : "Masuk ke studio (satu akun)"}
          </p>
        </div>

        {authLoading ? (
          <div className="glass-card p-6 text-center text-muted-foreground">Memuat...</div>
        ) : (
          <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5">
            {isSignUp ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" /> Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="input-glass w-full"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" /> Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="nama_pengguna"
                    className="input-glass w-full"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" /> Email atau Username
                </label>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="email@contoh.com atau username"
                  className="input-glass w-full"
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Lock className="h-4 w-4 text-muted-foreground" /> Kata Sandi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-glass w-full"
                required
                minLength={6}
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? "Memuat..." : isSignUp ? "Buat Akun & Masuk" : "Masuk"}
              {isSignUp ? <UserPlus className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
            {isDev && hasAccount === true && !isSignUp && (
              <button
                type="button"
                onClick={handleDevQuickLogin}
                disabled={loading}
                className="w-full py-2.5 rounded-xl border border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm font-medium hover:bg-amber-500/20 transition-colors flex items-center justify-center gap-2"
              >
                <Zap className="h-4 w-4" />
                Login cepat (dev)
              </button>
            )}
            {hasAccount === true && !isSignUp && (
              <p className="text-xs text-center text-muted-foreground">Aplikasi ini hanya mendukung satu akun.</p>
            )}
          </form>
        )}
      </motion.div>
    </div>
  );
}
