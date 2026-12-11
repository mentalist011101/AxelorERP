export type Tone = "done" | "wait" | "alert" | undefined;
export type Action = { label: string; message: string; primary?: boolean; prefill?: boolean };
/** Objet citable dans le panneau de contexte */
export type Ref = { kind: "article" | "commande"; code: string } | null | undefined;

export type Card =
  | { id: string; type: "chiffres"; title: string; accent?: string; date?: string; unit?: string;
      items: { label: string; value: string; tone?: Tone }[] }
  | { id: string; type: "stock"; title: string; total: number; unit?: string; alert?: string | null; ref?: Ref;
      rows: { location: string; qty: number; future?: number; ratio: number; alert?: string | null }[] }
  | { id: string; type: "liste"; title: string; subtitle?: string; footer?: string; empty?: string;
      rows: { primary: string; secondary?: string | null; value?: string; extra?: string | null; tone?: Tone;
              action?: Action | null; ref?: Ref }[] }
  | { id: string; type: "confirmation"; tool: string; title: string; confirm_label: string; notes: string[];
      more: number; lines: { label: string; qty: string; amount: string }[];
      totals: { ht: string; tva: string; ttc: string; estimate?: boolean } | null }
  | { id: string; type: "suivi"; title: string; amount: string; info?: string | null; actions: Action[]; ref?: Ref;
      steps: { label: string; state: "done" | "current" | "todo" }[] }
  | { id: string; type: "installation"; title: string; done: number; total: number;
      steps: { key: string; label: string; state: "done" | "current" | "todo" | "error"; detail?: string }[] }
  | { id: string; type: "erreur"; title: string; text: string; hint?: string | null };

export type Step = { label: string; tool?: string; ms?: number; ok?: boolean };
export type UserMsg = { role: "user"; text: string };
export type BotMsg = {
  role: "assistant";
  text: string;
  cards: Card[];
  status: string[];
  steps: Step[];
  pending?: string | null; // étape en cours (évènement status sans step encore)
  suggestions: Action[];
  note?: string | null;
  error?: string;
  done: boolean;
  ts: number;
};
export type Msg = UserMsg | BotMsg;

export type Space = { key: string; counter: string | null; label: string; icon: string; message: string };
export type Command = { cmd: string; label: string; text: string };
export type Profile = {
  user: { name: string; login: string; role: string; role_label: string; company?: string | null };
  spaces: Space[];
  commands: Command[];
  starters: Action[];
  axelor_url?: string | null;
  security?: { mfa: boolean };
  assistant?: { providers: { name: string; model: string }[] };
};
export type Recent = { id: string; title: string; updated: string };
export type Home = {
  alert: { count: number; headline: string; message: string } | null;
  counters: Record<string, number>;
};

export type Move = { date: string; document: string; type: string; qty: number; from?: string; to?: string; party?: string };
export type ArticleCtx = {
  kind: "article"; code: string; name: string; category?: string; unit?: string; price?: string;
  stock: number; reserved: number; low: boolean; alert?: string | null;
  locations: { location: string; qty: number }[];
  sold7: { qty: number; amount: string | null }; sold30: { qty: number; amount: string | null };
  moves: Move[]; actions: Action[];
};
export type OrderCtx = {
  kind: "commande"; code: string; name: string; status?: string; delivery?: string; invoicing?: string;
  seller?: string; date?: string; lines: string[]; total_ht?: string; tva?: string; total_ttc?: string;
  invoiced?: string; steps: { label: string; state: "done" | "current" | "todo" }[]; info?: string | null;
  actions: Action[];
};
export type ContextData = ArticleCtx | OrderCtx;
