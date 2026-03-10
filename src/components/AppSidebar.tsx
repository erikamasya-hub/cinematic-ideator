import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Wand2, FolderOpen, Users, FileText,
  List, Settings, X
} from "lucide-react";

const navItems = [
  { title: "Dasbor", to: "/", icon: LayoutDashboard },
  { title: "Buat Prompt", to: "/prompt-builder", icon: Wand2 },
  { title: "Proyek", to: "/projects", icon: FolderOpen },
  { title: "Karakter", to: "/characters", icon: Users },
  { title: "Template", to: "/templates", icon: FileText },
  { title: "Dropdown", to: "/dropdowns", icon: List },
  { title: "Pengaturan", to: "/settings", icon: Settings },
];

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function AppSidebar({ open, onClose }: AppSidebarProps) {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm md:hidden" onClick={onClose} />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64 border-r border-border bg-sidebar flex flex-col
          transition-transform duration-300
          md:relative md:translate-x-0
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Wand2 className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-base tracking-tight text-foreground">Studio Prompt</span>
          </div>
          <button onClick={onClose} className="md:hidden btn-ghost p-1.5">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="text-xs text-muted-foreground text-center">Studio Prompt Video AI v1.0</div>
        </div>
      </aside>
    </>
  );
}
