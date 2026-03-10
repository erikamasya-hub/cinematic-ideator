import { NavLink } from "react-router-dom";
import { LayoutDashboard, Wand2, FolderOpen, Settings } from "lucide-react";

const items = [
  { title: "Dasbor", to: "/", icon: LayoutDashboard },
  { title: "Prompt", to: "/prompt-builder", icon: Wand2 },
  { title: "Proyek", to: "/projects", icon: FolderOpen },
  { title: "Setelan", to: "/settings", icon: Settings },
];

export function MobileBottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden border-t border-border bg-card/90 backdrop-blur-xl">
      <div className="flex items-center justify-around h-14">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            <span>{item.title}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
