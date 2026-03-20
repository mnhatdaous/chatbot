const BASE = "/api/chats";

export async function fetchChats() {
  const res = await fetch(BASE);
  return res.json();
}

export async function fetchChat(id, { limit, before } = {}) {
  const params = new URLSearchParams();
  if (limit) params.set("limit", limit);
  if (before != null) params.set("before", before);
  const query = params.toString();
  const res = await fetch(`${BASE}/${id}${query ? `?${query}` : ""}`);
  return res.json();
}

export async function createChat() {
  const res = await fetch(BASE, { method: "POST" });
  return res.json();
}

export async function sendMessage(chatId, content, files = []) {
  const form = new FormData();
  form.append("content", content);
  files.forEach((f) => form.append("files", f));

  const res = await fetch(`${BASE}/${chatId}/messages`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    if (res.status === 413) {
      throw new Error("File is too large. Maximum size is 10MB.");
    }
    const text = await res.text();
    try {
      const data = JSON.parse(text);
      throw new Error(data.error || "Failed to send message");
    } catch (e) {
      if (e.message) throw e;
      throw new Error("Failed to send message");
    }
  }

  return res.json();
}

export async function updateChatTitle(id, title) {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return res.json();
}

export async function deleteChat(id) {
  await fetch(`${BASE}/${id}`, { method: "DELETE" });
}
