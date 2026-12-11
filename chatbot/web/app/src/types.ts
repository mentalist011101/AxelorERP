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
  reporting?: boolean;
  assistant?: { providers: { name: string; model: string }[] };
};
// ------------------------------------------------------------------ Reportings (GET /api/reporting)
export type Periode = "jour" | "semaine" | "mois";
export type RepTone = "green" | "orange" | "red" | "violet" | "blue";
export type RepAction =
  | { type: "outil"; tool: "transferer_stock" | "commander_fournisseur"; label: string; args: Record<string, string | number> }
  | { type: "relancer"; label: string }
  | { type: "cloture"; label: string }
  | { type: "voir"; label: string; bloc: string };
export type Kpi = { key: string; label: string; icon: string; tone: RepTone; value: number; unit?: string;
  delta?: number | null; spark?: number[]; note?: string | null; restreint?: boolean };
export type Facture = { facture: string; client: string; telephone?: string | null; reste: number; echeance?: string | null;
  retard: number; commande?: string | null; action?: RepAction | null };
export type Report = {
  periode: { code: Periode; titre: string; sous_titre: string; debut: string; fin: string } | null;
  role?: string;
  blocs: string[];
  indisponible?: string;
  essentiel?: { tone: RepTone; icon: string; titre: string; texte: string; action?: RepAction | null }[];
  kpis?: Kpi[];
  serie?: { titre: string; labels: string[]; cur: number[]; prev: number[]; meilleur: number | null; info: string };
  encaissements?: { modes: { mode: string; montant: number }[]; total: number; paiements: number; decaisse: number;
    caisse?: { encaisse_especes: number; paye_especes: number; attendu: number; par_mode: { mode: string; montant: number }[];
      action?: RepAction | null } };
  factures?: { total: number; nombre: number; tranches: { label: string; montant: number; nombre: number; tone: "ok" | "wait" | "alert" }[];
    lignes: Facture[] };
  top?: { code: string; nom: string; qte: number; ca_ht: number; boutique?: number | null }[];
  stock?: { code: string; nom: string; boutique: number; reserve: number; total: number; statut: string;
    tone: "alert" | "wait"; action?: RepAction | null }[];
  stock_total?: number;
  vendeurs?: { nom: string; commandes: number; montant: number }[];
  mouvements?: { nombre: number; lignes: { date: string; document: string; type: string; article: string; quantite: number;
    de?: string | null; vers?: string | null; tiers?: string | null }[] };
};
export type ActionResult = {
  a_confirmer?: boolean; resume?: string; details?: string[];
  precision_demandee?: string; choix?: string[]; parametre?: string;
  fait?: boolean; erreur?: { titre: string; texte: string; conseil?: string | null };
  [k: string]: unknown;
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
