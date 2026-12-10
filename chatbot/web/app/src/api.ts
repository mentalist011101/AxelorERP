import type { Card, Profile, Recent } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string, public restart = false) {
    super(message);
  }
}

export type CodeStep = { step: "code"; methods: string[] };

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, body.detail || "Le serveur ne répond pas.", Boolean(body.restart));
  return body as T;
}

export const api = {
  me: () => json<Profile>("/api/me"),
  /** Profil si la connexion est faite, ou { step: "code" } si Axelor attend le code de vérification (2FA). */
  login: (username: string, password: string) =>
    json<Profile | CodeStep>("/api/login", { method: "POST", body: JSON.stringify({ username, password }) }),
  loginCode: (code: string) => json<Profile>("/api/login", { method: "POST", body: JSON.stringify({ code }) }),
  logout: () => json<{ ok: boolean }>("/api/logout", { method: "POST", body: "{}" }),
  recents: () => json<{ items: Recent[] }>("/api/conversations"),
  conversation: (id: string) => json<{ id: string; messages: unknown[] }>(`/api/conversations/${id}`),
  home: () => json<{ alert: { count: number; headline: string; message: string } | null }>("/api/home"),
};

export type ChatEvent =
  | { type: "meta"; conversation_id: string; title: string }
  | { type: "status"; label: string }
  | { type: "card"; card: Card }
  | { type: "text"; delta: string }
  | { type: "text_reset"; text: string }
  | { type: "suggestions"; items: string[] }
  | { type: "done" }
  | { type: "error"; message: string };

/** POST /api/chat, puis lecture du flux SSE évènement par évènement. */
export async function chat(conversationId: string | null, message: string, onEvent: (e: ChatEvent) => void) {
  const r = await fetch("/api/chat", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ conversation_id: conversationId, message }),
  });
  if (!r.ok || !r.body) {
    const body = await r.json().catch(() => ({}));
    throw new ApiError(r.status, body.detail || "Le serveur ne répond pas.");
  }
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let cut;
    while ((cut = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, cut);
      buf = buf.slice(cut + 2);
      let kind = "message";
      let data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event: ")) kind = line.slice(7);
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      const d = data ? JSON.parse(data) : {};
      if (kind === "card") onEvent({ type: "card", card: d as Card });
      else onEvent({ type: kind, ...d } as ChatEvent);
    }
  }
}
