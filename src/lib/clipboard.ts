/**
 * Salin teks ke clipboard. Pakai Clipboard API kalau aman, fallback ke execCommand.
 * Berfungsi di HTTP (non-secure) dan saat clipboard API tidak tersedia.
 */
export function copyToClipboard(text: string): Promise<boolean> {
  if (!text || typeof text !== "string") return Promise.resolve(false);

  const fallback = (): boolean => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  try {
    const nav = typeof navigator !== "undefined" ? navigator : null;
    const clipboard = nav?.clipboard;
    const writeText = clipboard?.writeText;
    if (typeof writeText === "function") {
      return writeText.call(clipboard, text).then(() => true).catch(() => fallback());
    }
  } catch {
    // ignore
  }
  return Promise.resolve(fallback());
}
