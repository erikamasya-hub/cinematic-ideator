const API_BASE = import.meta.env.VITE_API_URL || "";

function getUserId(): string | null {
  try {
    return localStorage.getItem("studio_user_id");
  } catch {
    return null;
  }
}

function headers(): HeadersInit {
  const h: HeadersInit = { "Content-Type": "application/json" };
  const uid = getUserId();
  if (uid) (h as Record<string, string>)["X-User-Id"] = uid;
  return h;
}

async function handleRes<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || "Request failed");
  return data as T;
}

export const api = {
  get base() {
    return API_BASE;
  },

  getUserId,

  async authSession(body: { email?: string; username?: string; login?: string; password: string }) {
    const res = await fetch(API_BASE + "/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await handleRes<{ user_id: string; email: string | null; username?: string | null }>(res);
    if (data.user_id) {
      localStorage.setItem("studio_user_id", data.user_id);
      if (data.email != null) localStorage.setItem("studio_user_email", data.email);
      if (data.username != null) localStorage.setItem("studio_user_username", data.username);
    }
    return data;
  },

  async authStatus() {
    const res = await fetch(API_BASE + "/api/auth/status");
    return handleRes<{ hasAccount: boolean; email?: string; username?: string | null }>(res);
  },

  async updateMe(body: { email?: string; username?: string; new_password?: string; current_password?: string }) {
    const res = await fetch(API_BASE + "/api/auth/me", {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    const data = await handleRes<{ user_id: string; email: string; username: string | null }>(res);
    if (data.email != null) localStorage.setItem("studio_user_email", data.email);
    if (data.username != null) localStorage.setItem("studio_user_username", data.username);
    return data;
  },

  // Projects
  async getProjects() {
    const res = await fetch(API_BASE + "/api/projects", { headers: headers() });
    return handleRes<unknown[]>(res);
  },
  async getProject(id: string) {
    const res = await fetch(API_BASE + "/api/projects/" + id, { headers: headers() });
    return handleRes<unknown>(res);
  },
  async createProject(body: { title?: string; idea_prompt?: string; duration_seconds?: number; scene_count?: number; template_used?: string; selected_characters?: any[]; selected_parameters?: Record<string, string> }) {
    const res = await fetch(API_BASE + "/api/projects", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateProject(id: string, body: Record<string, unknown>) {
    const res = await fetch(API_BASE + "/api/projects/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async deleteProject(id: string) {
    const res = await fetch(API_BASE + "/api/projects/" + id, { method: "DELETE", headers: headers() });
    if (res.status !== 204) await handleRes(res);
  },

  // Characters
  async getCharacters() {
    const res = await fetch(API_BASE + "/api/characters", { headers: headers() });
    return handleRes<unknown[]>(res);
  },
  async getCharacter(id: string) {
    const res = await fetch(API_BASE + "/api/characters/" + id, { headers: headers() });
    return handleRes<unknown>(res);
  },
  async createCharacter(body: { name: string; description_prompt?: string; visual_style?: string; cdn_image_url?: string; generated_prompt?: string }) {
    const res = await fetch(API_BASE + "/api/characters", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateCharacter(id: string, body: { name?: string; description_prompt?: string; visual_style?: string; cdn_image_url?: string; generated_prompt?: string }) {
    const res = await fetch(API_BASE + "/api/characters/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async deleteCharacter(id: string) {
    const res = await fetch(API_BASE + "/api/characters/" + id, { method: "DELETE", headers: headers() });
    if (res.status !== 204) await handleRes(res);
  },

  // Scenes
  async getScenes(projectId: string) {
    const res = await fetch(API_BASE + "/api/scenes?project_id=" + encodeURIComponent(projectId), { headers: headers() });
    return handleRes<unknown[]>(res);
  },
  async createScene(body: { project_id: string; scene_number?: number; duration_seconds?: number; scene_description?: string; prompt_json?: unknown }) {
    const res = await fetch(API_BASE + "/api/scenes", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateScene(id: string, body: { prompt_json?: unknown; scene_description?: string }) {
    const res = await fetch(API_BASE + "/api/scenes/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },

  // Dropdowns (categories + options)
  async getDropdowns() {
    const res = await fetch(API_BASE + "/api/dropdowns", { headers: headers() });
    return handleRes<unknown[]>(res);
  },
  async createDropdownCategory(body: { name: string; slug?: string }) {
    const res = await fetch(API_BASE + "/api/dropdowns/categories", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateDropdownCategory(id: string, body: { name?: string; slug?: string }) {
    const res = await fetch(API_BASE + "/api/dropdowns/categories/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async deleteDropdownCategory(id: string) {
    const res = await fetch(API_BASE + "/api/dropdowns/categories/" + id, { method: "DELETE", headers: headers() });
    if (res.status !== 204) await handleRes(res);
  },
  async createDropdownOption(body: { category_id: string; label: string; value?: string; prompt_text?: string }) {
    const res = await fetch(API_BASE + "/api/dropdowns/options", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateDropdownOption(id: string, body: { label?: string; value?: string; prompt_text?: string }) {
    const res = await fetch(API_BASE + "/api/dropdowns/options/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async deleteDropdownOption(id: string) {
    const res = await fetch(API_BASE + "/api/dropdowns/options/" + id, { method: "DELETE", headers: headers() });
    if (res.status !== 204) await handleRes(res);
  },

  // Templates
  async getTemplates() {
    const res = await fetch(API_BASE + "/api/templates", { headers: headers() });
    return handleRes<unknown[]>(res);
  },
  async getTemplate(id: string) {
    const res = await fetch(API_BASE + "/api/templates/" + id, { headers: headers() });
    return handleRes<unknown>(res);
  },
  async createTemplate(body: { template_name: string; description?: string; preview_cdn_image?: string; prompt_structure?: unknown }) {
    const res = await fetch(API_BASE + "/api/templates", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async updateTemplate(id: string, body: { template_name?: string; description?: string; preview_cdn_image?: string; prompt_structure?: unknown }) {
    const res = await fetch(API_BASE + "/api/templates/" + id, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return handleRes<unknown>(res);
  },
  async deleteTemplate(id: string) {
    const res = await fetch(API_BASE + "/api/templates/" + id, { method: "DELETE", headers: headers() });
    if (res.status !== 204) await handleRes(res);
  },

  // Project videos
  async getProjectVideos(projectId: string) {
    const res = await fetch(API_BASE + "/api/project-videos?project_id=" + encodeURIComponent(projectId), { headers: headers() });
    return handleRes<unknown[]>(res);
  },

  // AI generate — dari client via Unified AI (env: VITE_UNIFIED_AI_URL, VITE_UNIFIED_AI_KEY)
  async aiGenerate(body: Record<string, unknown>) {
    const { aiGenerateClient } = await import("@/lib/unified-ai-client");
    return aiGenerateClient(body);
  },

  /** Generate dengan streaming: onChunk(teks) dipanggil tiap ada teks baru. Untuk character-analysis / character-description. */
  async aiGenerateStream(
    body: Record<string, unknown>,
    onChunk: (text: string) => void
  ): Promise<{ result?: string; scene?: unknown; scenes?: unknown[] }> {
    const type = body.type as string;
    if (type === "character-analysis" || type === "character-description") {
      const { aiGenerateStreamClient } = await import("@/lib/unified-ai-client");
      return aiGenerateStreamClient(body, onChunk);
    }
    return this.aiGenerate(body);
  },
};
