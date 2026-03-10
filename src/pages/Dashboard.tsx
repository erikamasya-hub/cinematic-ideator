import { LayoutDashboard, Film, Wand2, Cpu } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };

export default function Dashboard() {
  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.getProjects(),
  });

  const sceneCount = (projects as any[]).reduce((s, p) => s + (p.scene_count || 0), 0);

  const stats = [
    { label: "Total Proyek", value: String(projects.length), icon: Film, color: "text-primary" },
    { label: "Total Adegan", value: String(sceneCount), icon: LayoutDashboard, color: "text-accent" },
  ];

  return (
    <div className="page-container space-y-8">
      <motion.div {...fadeUp} transition={{ duration: 0.4 }}>
        <h1 className="page-title">Dasbor</h1>
        <p className="page-subtitle mt-1">Ringkasan studio prompt video AI Anda</p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} className="stat-card glass-card-hover" {...fadeUp} transition={{ duration: 0.4, delay: i * 0.08 }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</span>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
            <span className="text-3xl font-bold tracking-tight">{stat.value}</span>
          </motion.div>
        ))}
      </div>

      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.35 }}>
        <h2 className="text-lg font-semibold mb-4">Aksi Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link to="/prompt-builder" className="glass-card-hover p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Wand2 className="h-5 w-5 text-primary" /></div>
            <div><div className="font-semibold text-sm">Buat Prompt Baru</div><div className="text-xs text-muted-foreground">Ubah ide menjadi video AI</div></div>
          </Link>
          <Link to="/characters" className="glass-card-hover p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center"><Cpu className="h-5 w-5 text-accent" /></div>
            <div><div className="font-semibold text-sm">Kelola Karakter</div><div className="text-xs text-muted-foreground">Buat karakter konsisten</div></div>
          </Link>
          <Link to="/projects" className="glass-card-hover p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center"><Film className="h-5 w-5 text-success" /></div>
            <div><div className="font-semibold text-sm">Riwayat Proyek</div><div className="text-xs text-muted-foreground">Lihat semua proyek Anda</div></div>
          </Link>
        </div>
      </motion.div>

      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.45 }}>
        <h2 className="text-lg font-semibold mb-4">Proyek Terbaru</h2>
        {projects.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <Film className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Belum ada proyek. Mulai buat prompt pertama Anda!</p>
            <Link to="/prompt-builder" className="btn-primary mt-4 inline-flex"><Wand2 className="h-4 w-4" /> Buat Prompt</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {projects.slice(0, 5).map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="glass-card-hover p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-sm">{p.title}</h3>
                  <p className="text-xs text-muted-foreground">{p.duration_seconds}s • {p.scene_count} adegan</p>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("id-ID")}</span>
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
