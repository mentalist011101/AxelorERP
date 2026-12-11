import { useRef, useState } from "react";
import {
  ArrowsLeftRight,
  Basket,
  Coins,
  CreditCard,
  DeviceMobile,
  Money,
  ChartBar,
  Check,
  Package,
  Receipt,
  ShoppingCart,
  Trophy,
  TrendUp,
  Truck,
  UserList,
  Warning,
  WarningCircle,
  Wrench,
  type Icon as PhIcon,
} from "@phosphor-icons/react";
import type { Action, Card, Ref, Tone } from "../../types";

export type Ctx = {
  live: boolean;
  onSend: (text: string) => void;
  onEdit: (prefill: string) => void;
  /** ouvre le panneau de contexte (feuille sur téléphone) sur un article ou une commande */
  onOpen: (ref: NonNullable<Ref>) => void;
  /** réponse déjà donnée à une carte de confirmation (conversation rouverte) */
  followUp?: "confirmed" | "cancelled" | null;
  /** une carte « À confirmer » suit dans le même message : c'est elle qui porte l'action */
  suppressActions?: boolean;
};

type ToneName = "violet" | "green" | "orange" | "blue" | "pink";
const TONE_TEXT: Record<string, string> = { done: "text-ok", wait: "text-warn", alert: "text-err" };
const tone = (t: Tone) => (t ? TONE_TEXT[t] : "text-ink");

/** Couleur et icône d'une liste, d'après son titre (le serveur ne fabrique que le contenu). */
function listLook(title: string): [ToneName, PhIcon] {
  const t = title.toLowerCase();
  if (t.includes("factur")) return ["orange", Receipt];
  if (t.includes("surveiller") || t.includes("rupture")) return ["orange", Warning];
  if (t.includes("meilleures")) return ["green", Trophy];
  if (t.includes("mouvement")) return ["blue", ArrowsLeftRight];
  if (t.includes("client")) return ["blue", UserList];
  if (t.includes("inventaire")) return ["pink", Wrench];
  return ["violet", Package];
}

/** En-tête compact (référence « Reporting ») : icône teintée, titre, détail gris, information à droite. */
function Head({ Icon, title, right, children }: { Icon: PhIcon; title: React.ReactNode; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[44px] items-center gap-2 border-b border-line-soft px-3.5 py-2.5">
      <Icon size={17} weight="duotone" className="shrink-0 tone-text" aria-hidden />
      <div className="min-w-0 flex-1 truncate text-[13.5px] leading-tight">
        <span className="font-semibold text-ink">{title}</span>
        {children && <span className="text-[12.5px] text-muted"> · {children}</span>}
      </div>
      {right && <div className="shrink-0 text-[12.5px] text-muted">{right}</div>}
    </div>
  );
}

/** Nom d'un objet ouvrant le panneau de contexte : lien (pas un bouton, pour garder les actions en tête). */
function Opener({ r, ctx, children, className = "" }: { r: Ref; ctx: Ctx; children: React.ReactNode; className?: string }) {
  if (!r) return <span className={className}>{children}</span>;
  return (
    <a
      href={`#${r.kind}-${r.code}`}
      title="Ouvrir la fiche"
      onClick={(e) => {
        e.preventDefault();
        ctx.onOpen(r);
      }}
      className={`decoration-line-2 underline-offset-[3px] hover:underline ${className}`}
    >
      {children}
    </a>
  );
}

/** « VEL-001 · Vélo adulte » : le code en mono discret, le nom en texte normal. */
function CodeName({ text }: { text: string }) {
  const m = /^([A-Z]{2,}[A-Z0-9-]*\d[\w-]*)\s[·–]\s(.+)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="mr-1.5 font-mono text-[11.5px] text-muted">{m[1]}</span>
      <span>{m[2]}</span>
    </>
  );
}

export function Button({ a, ctx, kind = "line" }: { a: Action; ctx: Ctx; kind?: "primary" | "line" | "link" }) {
  const [sent, setSent] = useState(false);
  const once = useRef(false);
  const cls =
    kind === "primary"
      ? "h-9 btn-accent px-3.5 font-semibold"
      : kind === "line"
        ? "h-9 border border-line-btn bg-card px-3 font-medium text-ink-2 hover:bg-raised"
        : "h-8 px-2 font-medium tone-text hover:underline";
  return (
    <button
      type="button"
      disabled={!ctx.live || sent}
      onClick={() => {
        if (a.prefill) return ctx.onEdit(a.message);
        if (once.current) return;
        once.current = true;
        setSent(true);
        ctx.onSend(a.message);
      }}
      className={`shrink-0 rounded-[10px] text-[13px] transition duration-150 ease-out disabled:opacity-45 ${cls}`}
    >
      {a.label}
    </button>
  );
}

function Gauge({ ratio, low, className = "" }: { ratio: number; low: boolean; className?: string }) {
  return (
    <span className={`block h-1 overflow-hidden rounded-full bg-gauge ${className}`} aria-hidden>
      <span className={`block h-1 rounded-full ${low ? "bar-low" : "bar-fill"}`} style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 5 : 0)}%` }} />
    </span>
  );
}

// ------------------------------------------------------------------ chiffres clés (tuiles « InfoTile » : icône teintée, valeur 20 px, libellé 12 px)
const ITEM_LOOK: [RegExp, PhIcon, ToneName][] = [
  [/commande|devis/i, ShoppingCart, "violet"],
  [/encaiss|paiement/i, Money, "green"],
  [/mtn|momo|orange money|mobile/i, DeviceMobile, "orange"],
  [/espèce|liquide/i, Money, "green"],
  [/carte|chèque|virement/i, CreditCard, "blue"],
  [/panier/i, Basket, "blue"],
  [/marge|bénéfice/i, TrendUp, "green"],
  [/coût|achat/i, Coins, "orange"],
  [/factur|impay|dû/i, Receipt, "orange"],
  [/ca |chiffre|ttc|ht/i, ChartBar, "blue"],
];
function itemLook(label: string): [PhIcon, ToneName] {
  const hit = ITEM_LOOK.find(([re]) => re.test(label + " "));
  return hit ? [hit[1], hit[2]] : [ChartBar, "violet"];
}

function Chiffres({ card }: { card: Extract<Card, { type: "chiffres" }> }) {
  const t: ToneName = card.accent === "vert" ? "green" : card.accent === "orange" ? "orange" : "violet";
  const Icon = card.title === "Bénéfice" ? TrendUp : card.accent === "violet" ? Wrench : ChartBar;
  return (
    <section aria-label={card.title} className={`card tone-${t}`}>
      <Head Icon={Icon} title={card.title} right={card.unit ? `en ${card.unit}` : undefined}>
        {card.date}
      </Head>
      <div className="grid grid-cols-1 gap-x-6 px-3.5 py-1.5 sm:grid-cols-2">
        {card.items.map((it) => {
          const [ItemIcon, itemTone] = itemLook(it.label);
          return (
            <div key={it.label} className={`tone-${itemTone} flex min-h-[38px] items-center gap-2.5`}>
              <ItemIcon size={16} className="shrink-0 tone-text" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-2">{it.label}</span>
              <span className={`num shrink-0 text-[14.5px] font-semibold ${it.tone === "done" ? "text-ok" : it.tone === "wait" ? "text-warn" : "text-ink"}`}>
                {it.value}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ stock par emplacement
function Stock({ card, ctx }: { card: Extract<Card, { type: "stock" }>; ctx: Ctx }) {
  const [code, name] = card.title.split(" – ");
  const future = card.rows.reduce((s, r) => s + (Number(r.future) || 0), 0);
  const low = card.alert === "rupture" || card.alert === "stock faible";
  return (
    <section aria-label={`Stock ${card.title}`} className={`card ${low ? "tone-orange" : "tone-violet"}`}>
      <Head
        Icon={Package}
        title={
          <Opener r={card.ref} ctx={ctx}>
            {name || card.title}
          </Opener>
        }
        right={
          <span className="text-ink">
            <span className="num font-display text-[17px] font-bold">{card.total}</span>
            {card.unit && <span className="ml-1 text-[12px] text-muted">{card.unit.toLowerCase()}</span>}
          </span>
        }
      >
        <span className="font-mono text-[11.5px]">{code}</span>
      </Head>
      <div className="flex flex-col gap-2.5 px-3.5 py-3">
        {card.rows.map((r) => {
          const lowRow = Boolean(r.alert);
          return (
            <div key={r.location} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[13.5px]">
                <span className="text-ink-2">{r.location}</span>
                <span className="flex items-center gap-2">
                  {lowRow && <Chip tone={r.alert === "rupture" ? "alert" : "wait"}>{r.alert === "rupture" ? "rupture" : "stock faible"}</Chip>}
                  <span className={`num w-8 text-right text-[14.5px] font-semibold ${r.alert === "rupture" ? "text-err" : "text-ink"}`}>{r.qty}</span>
                </span>
              </div>
              <Gauge ratio={r.ratio} low={lowRow} />
            </div>
          );
        })}
        {card.rows.length === 0 && <p className="text-[13px] text-muted">Aucun stock dans les emplacements.</p>}
        {future > 0 && future !== card.total && (
          <p className="text-[12px] text-muted">
            Prévu après livraisons et réceptions : <span className="num font-medium text-ink-3">{future}</span>
          </p>
        )}
      </div>
    </section>
  );
}

/** Pastille d'état (référence « Inventaires ») : fond discret, icône et texte colorés. */
function Chip({ tone: t, children }: { tone: "ok" | "wait" | "alert"; children: React.ReactNode }) {
  const cls = t === "ok" ? "text-ok" : t === "wait" ? "text-warn" : "text-err";
  const I = t === "ok" ? Check : t === "wait" ? Warning : WarningCircle;
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-[6px] border border-line-2 bg-surface px-2 text-[12px] font-medium ${cls}`}>
      <I size={12} weight="bold" aria-hidden />
      {children}
    </span>
  );
}

// ------------------------------------------------------------------ liste (articles, factures, mouvements…)
function Liste({ card, ctx }: { card: Extract<Card, { type: "liste" }>; ctx: Ctx }) {
  const [all, setAll] = useState(false);
  const [t, Icon] = listLook(card.title);
  const ranked = card.title.toLowerCase().includes("meilleures");
  const rows = all ? card.rows : card.rows.slice(0, 8);
  return (
    <section aria-label={card.title} className={`card tone-${t}`}>
      <Head Icon={Icon} title={card.title} right={card.rows.length > 0 ? <span className="num rounded-full bg-[rgb(var(--tone)/0.14)] px-2 py-0.5 text-[12px] font-semibold tone-text">{card.rows.length}</span> : null}>
        {card.subtitle}
      </Head>
      {card.rows.length === 0 ? (
        <p className="px-3.5 py-3 text-[13.5px] text-muted">{card.empty || "Rien à afficher."}</p>
      ) : (
        <ul className="mx-2 mb-2">
          {rows.map((r, i) => (
            <li key={i} className="flex min-h-[48px] items-center gap-3 rounded-[10px] px-2 py-2 hover:bg-[rgb(var(--tone)/0.06)]">
              {ranked && <span className="num w-6 shrink-0 text-center font-display text-[17px] font-bold tone-text">{i + 1}</span>}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] text-ink">
                  <Opener r={r.ref} ctx={ctx}>
                    <CodeName text={r.primary} />
                  </Opener>
                </div>
                {(r.secondary || r.extra) && (
                  <div className="truncate text-[12px] text-muted">{[r.secondary, r.extra].filter(Boolean).join(" · ")}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {r.value &&
                  (r.tone === "alert" || r.tone === "wait" ? (
                    <Chip tone={r.tone === "alert" ? "alert" : "wait"}>{r.value}</Chip>
                  ) : (
                    <span className={`num text-[14px] font-semibold ${tone(r.tone)}`}>{r.value}</span>
                  ))}
                {r.action && <Button a={r.action} ctx={ctx} kind="link" />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {card.rows.length > 8 && (
        <button type="button" onClick={() => setAll(!all)} className="h-10 w-full border-t border-line-soft text-[13px] font-medium tone-text hover:bg-[rgb(var(--tone)/0.05)]">
          {all ? "Réduire" : `Voir tout (${card.rows.length})`}
        </button>
      )}
      {card.footer && (
        <div className="num flex justify-end border-t border-line-soft px-3.5 py-2.5 text-[14px] font-semibold text-ink">{card.footer}</div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ confirmation
function Badge({ state }: { state: "idle" | "confirmed" | "cancelled" }) {
  const cls = state === "idle" ? "bg-orange/15 text-warn" : state === "confirmed" ? "bg-green/15 text-ok" : "bg-gauge text-muted";
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${cls}`}>
      {state === "idle" ? "À confirmer" : state === "confirmed" ? "Confirmé" : "Annulé"}
    </span>
  );
}

function confirmIcon(tool: string): PhIcon {
  if (tool.includes("paiement") || tool.includes("facture")) return Receipt;
  if (tool.includes("livraison")) return Truck;
  if (tool.includes("etape") || tool.includes("societe") || tool.includes("stock") || tool.includes("inventaire")) return Wrench;
  return ShoppingCart;
}

function Confirmation({ card, ctx }: { card: Extract<Card, { type: "confirmation" }>; ctx: Ctx }) {
  const [state, setState] = useState<"idle" | "confirmed" | "cancelled">("idle");
  const once = useRef(false);
  const act = (next: "confirmed" | "cancelled", message: string) => {
    if (once.current) return; // un seul envoi, même sur double-clic
    once.current = true;
    setState(next);
    ctx.onSend(message);
  };
  const shown = state !== "idle" ? state : ctx.followUp || "idle";
  const off = !ctx.live || shown !== "idle";
  return (
    <section aria-label={card.title} className={`card ${shown === "confirmed" ? "tone-green" : shown === "cancelled" ? "" : "tone-orange"}`}>
      <Head Icon={confirmIcon(card.tool)} title={card.title} right={<Badge state={shown} />} />
      {card.lines.length > 0 && (
        <div className="mx-4 overflow-hidden rounded-[12px] border border-line-soft">
          <div className="grid grid-cols-[minmax(0,1fr)_44px_96px] gap-2 bg-surface px-3 py-2 text-[11.5px] font-medium text-muted sm:grid-cols-[minmax(0,1fr)_60px_120px]">
            <span>Article</span>
            <span className="text-right">Qté</span>
            <span className="text-right">Montant</span>
          </div>
          {card.lines.map((l, i) => (
            <div key={i} className="grid min-h-[42px] grid-cols-[minmax(0,1fr)_44px_96px] items-center gap-2 border-t border-line-soft px-3 py-2 text-[13.5px] sm:grid-cols-[minmax(0,1fr)_60px_120px]">
              <span className="break-words">
                <CodeName text={l.label} />
              </span>
              <span className="num text-right text-ink-3">{l.qty}</span>
              <span className="num text-right font-medium">{l.amount}</span>
            </div>
          ))}
        </div>
      )}
      {(card.notes.length > 0 || card.more > 0) && (
        <div className="px-4 pt-3">
          {card.notes.map((n, i) => (
            <p key={i} className="py-0.5 leading-relaxed text-ink-2">
              {n}
            </p>
          ))}
          {card.more > 0 && <p className="py-0.5 text-[12px] text-muted">… et {card.more} ligne(s) de plus.</p>}
        </div>
      )}
      {card.totals && (
        <div className="flex items-end justify-between gap-3 px-4 pt-3.5">
          <div className="num text-[12px] leading-relaxed text-muted">
            HT {card.totals.ht} · TVA 19,25 % {card.totals.tva}
          </div>
          <div className="text-right">
            <div className="text-[11.5px] text-muted">{card.totals.estimate ? "Total TTC estimé" : "Total TTC"}</div>
            <div className="num font-display text-[22px] font-bold leading-tight">{card.totals.ttc}</div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 px-4 pb-4 pt-4">
        <button
          type="button"
          disabled={off}
          onClick={() => act("confirmed", "Oui, je confirme.")}
          className="btn-accent h-10 rounded-[11px] px-4 text-[13.5px] font-semibold transition duration-150 disabled:opacity-40"
        >
          {card.confirm_label}
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => ctx.onEdit("Modifie : ")}
          className="h-10 rounded-[11px] border border-line-btn bg-card px-3.5 text-[13.5px] font-medium text-ink-2 hover:bg-raised disabled:opacity-40"
        >
          Modifier
        </button>
        <button type="button" disabled={off} onClick={() => act("cancelled", "Non, annule.")} className="h-10 px-2 text-[13.5px] text-ink-3 hover:text-ink disabled:opacity-40">
          Annuler
        </button>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ suivi de vente : 5 étapes reliées
type StepItem = { label: string; state: "done" | "current" | "todo" };

export function Steps({ steps, vertical = false }: { steps: StepItem[]; vertical?: boolean }) {
  const node = (s: StepItem) =>
    s.state === "done" ? (
      <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-ok text-white">
        <Check size={12} weight="bold" aria-hidden />
      </span>
    ) : s.state === "current" ? (
      <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-warn-bar">
        <span className="h-2 w-2 rounded-full bg-warn-bar" />
      </span>
    ) : (
      <span className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-gauge" />
    );
  const label = (s: StepItem) => (
    <span className="sr-only">{s.state === "done" ? " : fait" : s.state === "current" ? " : en cours" : " : à venir"}</span>
  );
  if (vertical)
    return (
      <ol className="flex flex-col">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex min-h-[34px] items-center gap-3 text-[13px]" aria-current={s.state === "current" ? "step" : undefined}>
            {i < steps.length - 1 && <span className={`absolute left-[10px] top-[26px] h-[16px] w-0.5 ${s.state === "done" ? "bg-ok" : "bg-gauge"}`} aria-hidden />}
            {node(s)}
            <span className={s.state === "todo" ? "text-ink-3" : "font-medium text-ink"}>
              {s.label}
              {label(s)}
            </span>
          </li>
        ))}
      </ol>
    );
  return (
    <ol className="grid grid-cols-5">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex flex-col items-center gap-1.5" aria-current={s.state === "current" ? "step" : undefined}>
          {i > 0 && (
            <span className={`absolute right-1/2 top-[10px] h-0.5 w-full -translate-x-[11px] ${s.state !== "todo" ? "bg-ok" : "bg-gauge"}`} style={{ width: "calc(100% - 22px)" }} aria-hidden />
          )}
          {node(s)}
          <span className={`text-center text-[11.5px] leading-tight sm:text-[12px] ${s.state === "done" ? "text-ok" : s.state === "current" ? "font-semibold text-warn" : "text-muted"}`}>
            {s.label}
            {label(s)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Suivi({ card, ctx }: { card: Extract<Card, { type: "suivi" }>; ctx: Ctx }) {
  const show = card.actions.length > 0 && !ctx.suppressActions;
  const finished = card.steps.every((s) => s.state === "done");
  return (
    <section aria-label={`Suivi de la vente : ${card.title}`} className={`card ${finished ? "tone-green" : "tone-violet"}`}>
      <Head
        Icon={ShoppingCart}
        title={
          <Opener r={card.ref} ctx={ctx}>
            {card.title}
          </Opener>
        }
        right={<span className="num font-display text-[17px] font-bold">{card.amount}</span>}
      />
      <div className="px-3 pb-4 pt-1">
        <Steps steps={card.steps} />
      </div>
      {(card.info || show) && (
        <div className="mx-3 mb-3 flex flex-col gap-3 rounded-[12px] bg-[rgb(var(--tone)/0.08)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          {card.info && <span className="text-[13.5px] leading-snug text-ink-2">{card.info}</span>}
          {show && (
            <div className="flex shrink-0 flex-wrap gap-2">
              {card.actions.map((a, i) => (
                <Button key={a.label} a={a} ctx={ctx} kind={i === 0 ? "primary" : "line"} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ installation
function Installation({ card }: { card: Extract<Card, { type: "installation" }> }) {
  const ratio = card.total ? card.done / card.total : 0;
  return (
    <section aria-label={card.title} className="card tone-pink">
      <Head Icon={Wrench} title={card.title} right={<span className="num font-display text-[20px] font-bold tone-text">{card.done}/{card.total}</span>} />
      <div className="px-4">
        <Gauge ratio={ratio} low={false} />
      </div>
      <ol className="grid grid-cols-1 gap-x-4 px-4 pb-4 pt-3 sm:grid-cols-2">
        {card.steps.map((s, i) => (
          <li key={s.key} className="flex min-h-[34px] items-center gap-2.5 text-[13px]">
            <span
              className={`flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                s.state === "done" ? "bg-ok text-white" : s.state === "current" ? "bg-warn-bar text-white" : s.state === "error" ? "bg-err text-white" : "border border-line-2 text-muted"
              }`}
            >
              {s.state === "done" ? <Check size={11} weight="bold" aria-hidden /> : s.state === "error" ? "!" : i + 1}
            </span>
            <span className={s.state === "todo" ? "text-ink-3" : "text-ink"}>
              {s.label}
              {s.state !== "done" && s.detail ? <span className="text-muted"> · {s.detail}</span> : null}
              <span className="sr-only">{s.state === "done" ? " : en place" : ""}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------------ erreur
function Erreur({ card }: { card: Extract<Card, { type: "erreur" }> }) {
  return (
    <section aria-label={card.title} role="alert" className="card" style={{ ["--tone" as string]: "248 113 113" }}>
      <Head Icon={WarningCircle} title={<span className="text-err">{card.title}</span>} />
      <div className="px-4 pb-4 pl-[60px]">
        <p className="leading-relaxed text-ink-2">{card.text}</p>
        {card.hint && <p className="mt-1 text-[12.5px] text-muted">{card.hint}</p>}
      </div>
    </section>
  );
}

export function CardView({ card, ctx }: { card: Card; ctx: Ctx }) {
  switch (card.type) {
    case "chiffres":
      return <Chiffres card={card} />;
    case "stock":
      return <Stock card={card} ctx={ctx} />;
    case "liste":
      return <Liste card={card} ctx={ctx} />;
    case "confirmation":
      return <Confirmation card={card} ctx={ctx} />;
    case "suivi":
      return <Suivi card={card} ctx={ctx} />;
    case "installation":
      return <Installation card={card} />;
    case "erreur":
      return <Erreur card={card} />;
  }
}
