export type Tone = "done" | "wait" | "alert" | undefined;
export type Action = { label: string; message: string; primary?: boolean };

export type Card =
  | { id: string; type: "chiffres"; title: string; accent?: string; date?: string; unit?: string;
      items: { label: string; value: string; tone?: Tone }[] }
  | { id: string; type: "stock"; title: string; total: number; unit?: string; alert?: string | null;
      rows: { location: string; qty: number; ratio: number; alert?: string | null }[] }
  | { id: string; type: "liste"; title: string; subtitle?: string; footer?: string; empty?: string;
      rows: { primary: string; secondary?: string | null; value?: string; extra?: string | null; tone?: Tone;
              action?: Action | null }[] }
  | { id: string; type: "confirmation"; tool: string; title: string; confirm_label: string; notes: string[];
      more: number; lines: { label: string; qty: string; amount: string }[];
      totals: { ht: string; tva: string; ttc: string; estimate?: boolean } | null }
  | { id: string; type: "suivi"; title: string; amount: string; info?: string | null; actions: Action[];
      steps: { label: string; state: "done" | "current" | "todo" }[] }
  | { id: string; type: "installation"; title: string; done: number; total: number;
      steps: { key: string; label: string; state: "done" | "current" | "todo" | "error"; detail?: string }[] }
  | { id: string; type: "erreur"; title: string; text: string; hint?: string | null };

export type UserMsg = { role: "user"; text: string };
export type BotMsg = {
  role: "assistant";
  text: string;
  cards: Card[];
  status: string[];
  suggestions: string[];
  error?: string;
  done: boolean;
  ts: number;
};
export type Msg = UserMsg | BotMsg;

export type Shortcut = { label: string; icon: string; message: string; accent: string };
export type Profile = {
  user: { name: string; login: string; role: string; role_label: string; company?: string | null };
  shortcuts: Shortcut[];
};
export type Recent = { id: string; title: string; updated: string };
