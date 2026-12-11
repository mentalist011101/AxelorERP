import type { Action, ActionResult, Card, ContextData, Home, Periode, Profile, Recent, Report, Step } from "./types";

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
  clearRecents: () => json<{ ok: boolean }>("/api/conversations", { method: "DELETE" }),
  conversation: (id: string) => json<{ id: string; messages: unknown[] }>(`/api/conversations/${id}`),
  home: () => json<Home>("/api/home"),
  context: (kind: string, code: string) =>
    json<ContextData>(`/api/context?kind=${encodeURIComponent(kind)}&code=${encodeURIComponent(code)}`),
  reporting: (p: Periode, fresh = false) => json<Report>(`/api/reporting?periode=${p}${fresh ? "&frais=1" : ""}`),
  /** Bouton d'action des Reportings : aperçu (confirmer=false), puis exécution. */
  action: (tool: string, args: Record<string, string | number>, confirmer: boolean) =>
    json<ActionResult>("/api/actions", { method: "POST", body: JSON.stringify({ tool, args, confirmer }) }),
};

export type ChatEvent =
  | { type: "meta"; conversation_id: string; title: string }
  | { type: "status"; label: string; tool?: string; kind?: string }
  | { type: "step"; label: string; tool: string; ms: number; ok: boolean }
  | { type: "card"; card: Card }
  | { type: "text"; delta: string }
  | { type: "text_reset"; text: string }
  | { type: "note"; text: string }
  | { type: "suggestions"; items: Action[] }
  | { type: "done" }
  | { type: "error"; message: string; relogin?: boolean };

export type { Step };

/** POST /api/chat, puis lecture du flux SSE évènement par évènement. `signal` arrête la lecture (bouton stop). */
export async function chat(
  conversationId: string | null,
  message: string,
  context: string,
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
) {
  const r = await fetch("/api/chat", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ conversation_id: conversationId, message, context }),
    signal,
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
