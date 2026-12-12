const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = "Something went wrong";
    try {
      const body = await res.json();
      message = body.detail || message;
    } catch {}
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  list: () => request("/api/notes"),
  get: (id) => request(`/api/notes/${id}`),
  create: (data) => request("/api/notes", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => request(`/api/notes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (id) => request(`/api/notes/${id}`, { method: "DELETE" }),
  summarize: (id) => request(`/api/notes/${id}/summarize`, { method: "POST" }),
  tags: (id) => request(`/api/notes/${id}/tags`, { method: "POST" }),
};