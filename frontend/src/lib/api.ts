import type { Experience, ExperienceCreate, Job, MatchResultsList, Resume, ResumeGenerateRequest } from "@/lib/types";

const API_BASE = "/api";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = body?.detail || body?.error?.message || res.statusText;
    throw new ApiError(msg, res.status);
  }

  return body;
}

// ========== 经历 API ==========

export const experiencesApi = {
  list: (params?: { category?: string; search?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category) sp.set("category", params.category);
    if (params?.search) sp.set("search", params.search);
    const qs = sp.toString();
    return request<{ items: Experience[]; total: number }>(
      `/experiences${qs ? `?${qs}` : ""}`
    );
  },

  get: (id: string) => request<Experience>(`/experiences/${id}`),

  create: (data: ExperienceCreate) =>
    request<{ data: { id: string } }>("/experiences", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<ExperienceCreate>) =>
    request<{ data: object }>(`/experiences/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/experiences/${id}`, { method: "DELETE" }),

  retag: (id: string) =>
    request<{ message: string }>(`/experiences/${id}/retag`, { method: "POST" }),
};

// ========== JD API ==========

export const jobsApi = {
  list: () => request<{ items: Job[]; total: number }>("/jobs"),

  get: (id: string) => request<Job>(`/jobs/${id}`),

  create: (data: { title?: string; company?: string; raw_text: string; source_type?: string }) =>
    request<{ data: { id: string } }>("/jobs", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: { title?: string; company?: string; raw_text?: string }) =>
    request<{ message: string }>(`/jobs/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<{ message: string }>(`/jobs/${id}`, { method: "DELETE" }),

  reanalyze: (id: string) =>
    request<{ message: string }>(`/jobs/${id}/reanalyze`, { method: "POST" }),
};

// ========== 匹配 API ==========

export const matchingApi = {
  run: (jobId: string) =>
    request<{ data: MatchResultsList }>(`/jobs/${jobId}/match`, { method: "POST" }),

  getResults: (jobId: string, minScore?: number) => {
    const qs = minScore !== undefined ? `?min_score=${minScore}` : "";
    return request<MatchResultsList>(`/jobs/${jobId}/matches${qs}`);
  },
};

// ========== 简历 API ==========

export const resumesApi = {
  generate: (data: ResumeGenerateRequest) =>
    request<{ data: { id: string; content_markdown: string } }>("/resumes/generate", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  list: () => request<{ items: Resume[]; total: number }>("/resumes"),

  get: (id: string) => request<Resume>(`/resumes/${id}`),

  delete: (id: string) =>
    request<{ message: string }>(`/resumes/${id}`, { method: "DELETE" }),

  exportUrl: (id: string, format: string) => `${API_BASE}/resumes/${id}/export?format=${format}`,
};
