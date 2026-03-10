import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

export interface AppUser {
  id: string;
  email: string | null;
  username: string | null;
}

export function useAuth() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAccount, setHasAccount] = useState<boolean | null>(null);

  useEffect(() => {
    const userId = api.getUserId();
    const email = localStorage.getItem("studio_user_email");
    const username = localStorage.getItem("studio_user_username");
    if (userId) {
      setUser({ id: userId, email: email || null, username: username || null });
    }
    api.authStatus().then((s) => setHasAccount(s.hasAccount)).catch(() => setHasAccount(false));
    setLoading(false);
  }, []);

  const signIn = useCallback(async (emailOrUsername: string, password: string) => {
    const data = await api.authSession({
      login: emailOrUsername.trim(),
      password,
    });
    setUser({ id: data.user_id, email: data.email ?? null, username: data.username ?? null });
    if (data.email != null) localStorage.setItem("studio_user_email", data.email);
    if (data.username != null) localStorage.setItem("studio_user_username", data.username);
  }, []);

  const signUp = useCallback(async (email: string, username: string, password: string) => {
    const data = await api.authSession({ email, username, password });
    setUser({ id: data.user_id, email: data.email ?? null, username: data.username ?? null });
    if (data.email != null) localStorage.setItem("studio_user_email", data.email);
    if (data.username != null) localStorage.setItem("studio_user_username", data.username || "");
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem("studio_user_id");
    localStorage.removeItem("studio_user_email");
    localStorage.removeItem("studio_user_username");
    setUser(null);
  }, []);

  const refreshUser = useCallback(() => {
    const userId = api.getUserId();
    const email = localStorage.getItem("studio_user_email");
    const username = localStorage.getItem("studio_user_username");
    if (userId) setUser({ id: userId, email: email || null, username: username || null });
  }, []);

  /** Hanya untuk development: login cepat dengan kredensial default (admin / admin123). Jangan dipakai di production. */
  const devQuickLogin = useCallback(async () => {
    await signIn("admin", "admin123");
  }, [signIn]);

  return { user, session: user ? { user } : null, loading, hasAccount, signIn, signUp, signOut, refreshUser, devQuickLogin };
}
