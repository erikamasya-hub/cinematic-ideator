import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  appType: "spa",
  server: {
    host: "::",
    port: 8080,
    hmr: { overlay: false },
    proxy: {
      "/api": { target: "http://localhost:3000", changeOrigin: true },
    },
  },
  build: {
    outDir: process.env.VERCEL === "1" ? "public" : "dist",
    emptyOutDir: process.env.VERCEL !== "1",
  },
  plugins: [
    {
      name: "spa-fallback",
      configureServer(server) {
        const fallback = (req: any, res: any, next: any) => {
          if (req.method !== "GET" && req.method !== "HEAD") return next();
          const pathname = (req.url || "").split("?")[0] || "/";
          if (pathname.startsWith("/api/")) return next();
          if (pathname.startsWith("/@") || pathname.startsWith("/node_modules")) return next();
          if (pathname === "/index.html") return next();
          const hasExtension = /\.[a-zA-Z0-9]+$/.test(pathname) && !pathname.endsWith(".html");
          if (hasExtension) return next();
          req.url = "/index.html";
          next();
        };
        server.middlewares.stack.unshift({ route: "", handle: fallback });
      },
    },
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
