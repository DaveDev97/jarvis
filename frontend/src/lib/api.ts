// Client API verso il backend FastAPI (proxied da Vite su /api).

export interface Project {
  id: string;
  name: string;
  path: string;
  status: string;
  doc_count: number;
  todo_count: number;
  priority_count: number;
  last_updated: string | null;
}

export interface Todo {
  text: string;
  source_file: string;
  line: number;
  done: boolean;
  priority: string;
}

export interface ProjectDetail extends Project {
  todos: Todo[];
  files: string[];
}

export interface QueryResponse {
  answer: string;
  model: string;
  sources: string[];
}

export interface ProposeEditResponse {
  project_id: string;
  file: string;
  original: string;
  proposed: string;
  diff: string;
  summary: string;
}

export interface ApplyEditResponse {
  success: boolean;
  message: string;
  commit_sha: string | null;
}

const BASE = ""; // stessa origine (proxy Vite) o file:// -> useremo path relativi

async function j<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  health: () => fetch(`${BASE}/api/health`).then((r) => j<{ status: string }>(r)),

  listProjects: () => fetch(`${BASE}/api/projects`).then((r) => j<Project[]>(r)),

  refreshProjects: () =>
    fetch(`${BASE}/api/projects/refresh`, { method: "POST" }).then((r) =>
      j<Project[]>(r)
    ),

  getProject: (id: string) =>
    fetch(`${BASE}/api/projects/${id}`).then((r) => j<ProjectDetail>(r)),

  query: (query: string, projectId: string | null) =>
    fetch(`${BASE}/api/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, project_id: projectId }),
    }).then((r) => j<QueryResponse>(r)),

  engineStatus: () =>
    fetch(`${BASE}/api/engine-status`).then((r) =>
      j<{ llama_local: boolean; claude_cli: boolean }>(r)
    ),

  voiceAvailable: () =>
    fetch(`${BASE}/api/voice/available`).then((r) =>
      j<{ available: boolean }>(r)
    ),

  transcribe: (blob: Blob) => {
    const fd = new FormData();
    fd.append("audio", blob, "audio.webm");
    return fetch(`${BASE}/api/voice/transcribe`, {
      method: "POST",
      body: fd,
    }).then((r) => j<{ text: string }>(r));
  },

  proposeEdit: (projectId: string, file: string, proposed: string, summary: string) =>
    fetch(
      `${BASE}/api/edits/propose?project_id=${encodeURIComponent(
        projectId
      )}&file=${encodeURIComponent(file)}&proposed=${encodeURIComponent(
        proposed
      )}&summary=${encodeURIComponent(summary)}`,
      { method: "POST" }
    ).then((r) => j<ProposeEditResponse>(r)),

  applyEdit: (projectId: string, file: string, proposed: string) =>
    fetch(`${BASE}/api/edits/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, file, proposed }),
    }).then((r) => j<ApplyEditResponse>(r)),
};
