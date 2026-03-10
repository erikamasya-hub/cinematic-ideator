/**
 * Auto kill proses yang memakai port 3000 (server) dan 8080 (frontend).
 * Cross-platform: Windows & Unix.
 */
import { execSync } from "node:child_process";

const PORTS = [3000, 8080];
const isWin = process.platform === "win32";

function killPort(port) {
  try {
    if (isWin) {
      const out = execSync(`netstat -ano | findstr :${port}`, { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
      const lines = out.trim().split(/\r?\n/).filter(Boolean);
      const pids = [...new Set(lines.map((line) => line.trim().split(/\s+/).pop()).filter((p) => p && p !== "0"))];
      for (const pid of pids) {
        try {
          execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
          console.log(`   Port ${port}: PID ${pid} dihentikan`);
        } catch (_) {}
      }
    } else {
      const pid = execSync(`lsof -ti:${port}`, { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] }).trim();
      if (pid) {
        execSync(`kill -9 ${pid}`, { stdio: "ignore" });
        console.log(`   Port ${port}: PID ${pid} dihentikan`);
      }
    }
  } catch (e) {
    const msg = e.message || "";
    if (msg.includes("findstr") || msg.includes("lsof") || e.status === 1) {
      // Tidak ada proses di port ini
    } else {
      console.log(`   Port ${port}: ${msg.slice(0, 50)}`);
    }
  }
}

console.log("🔌 Menghentikan proses di port 3000 dan 8080...");
PORTS.forEach(killPort);
console.log("✅ Selesai.\n");
