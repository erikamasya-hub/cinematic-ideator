import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, LogOut } from "lucide-react";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { FloatingAiChat } from "./FloatingAiChat";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { useDataCache } from "@/hooks/useDataCache";
import { toast } from "sonner";

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOut } = useAuth();

  // Preload all data into cache
  useDataCache(user?.id);

  const handleLogout = async () => {
    await signOut();
    toast.success("Berhasil keluar");
  };

  return (
    <div className="h-screen flex w-full bg-background overflow-hidden">
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {/* Fixed header */}
        <header className="h-14 flex items-center justify-between px-4 md:px-6 border-b border-border bg-card/80 backdrop-blur-xl shrink-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden btn-ghost p-2">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden md:block text-xs text-muted-foreground">{user?.username || user?.email || "—"}</div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button onClick={handleLogout} className="btn-ghost p-2" title="Keluar">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />

      <FloatingAiChat />
    </div>
  );
}
