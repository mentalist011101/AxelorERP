import { useRef, useState } from "react";
import { Check, Warning, WarningCircle } from "@phosphor-icons/react";
import type { Action, Card, Tone } from "../../types";

export type Ctx = {
  live: boolean;
  onSend: (text: string) => void;
  onEdit: (prefill: string) => void;
  /** réponse déjà donnée à une carte de confirmation (conversation rouverte) */
  followUp?: "confirmed" | "cancelled" | null;
  /** une carte « À confirmer » suit dans le même message : c'est elle qui porte l'action */
  suppressActions?: boolean;
};

const shell = "rounded-xl border border-line bg-panel shadow-soft";
const ACCENT_BG: Record<string, string> = { vert: "bg-done-bar", orange: "bg-wait-bar", violet: "bg-accent" };
const TONE: Record<string, string> = { done: "text-done", wait: "text-wait", alert: "text-danger" };
const tone = (t: Tone) => (t ? TONE[t] : "text-ink");

function Header({ accent, title, right }: { accent?: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[12px] text-muted">
      <span className="flex min-w-0 items-center gap-2">
        <span className={`h-4 w-4 shrink-0 rounded ${ACCENT_BG[accent || "violet"]}`} aria-hidden />
        <strong className="truncate text-[14px] font-semibold text-ink">{title}</strong>
      </span>
      {right}
    </div>
  );
}

function Pill({ children, kind = "wait" }: { children: React.ReactNode; kind?: "wait" | "done" | "off" }) {
  const cls =
    kind === "wait"
      ? "bg-[#F5A55A] text-[#1A1206]"
      : kind === "done"
        ? "bg-done-bar text-[#0E1A14]"
        : "bg-track text-ink-2";
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${cls}`}>{children}</span>;
}

function ActionButton({ a, ctx, light }: { a: Action; ctx: Ctx; light?: boolean }) {
  const [sent, setSent] = useState(false);
  const once = useRef(false);
  return (
    <button
      type="button"
      disabled={!ctx.live || sent}
      onClick={() => {
        if (once.current) return;
        once.current = true;
        setSent(true);
        ctx.onSend(a.message);
      }}
      className={`min-h-[44px] shrink-0 rounded-[10px] px-3.5 text-[13px] font-semibold disabled:opacity-50 ${
        a.primary || light ? "bg-ink text-bg" : "border border-line-strong text-ink"
      }`}
    >
      {a.label}
    </button>
  );
}

// ------------------------------------------------------------------ chiffres
function Chiffres({ card }: { card: Extract<Card, { type: "chiffres" }> }) {
  return (
    <section aria-label={card.title} className={`${shell} flex flex-col gap-3.5 px-[18px] py-4`}>
      <Header
        accent={card.accent}
        title={card.title}
        right={<span className="shrink-0">{[card.date, card.unit && `en ${card.unit}`].filter(Boolean).join(" · ")}</span>}
      />
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {card.items.map((it) => (
          <div key={it.label} className="flex items-center justify-between gap-2 text-[14px]">
            <span className={it.tone === "wait" ? "text-wait" : "text-ink-2"}>{it.label}</span>
            <strong className={`num text-[16px] font-semibold ${tone(it.tone)}`}>{it.value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ stock
function Stock({ card }: { card: Extract<Card, { type: "stock" }> }) {
  return (
    <section aria-label={`Stock ${card.title}`} className={`${shell} flex flex-col gap-3 p-4`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">{card.title}</span>
        <span className="num text-[24px] font-semibold">
          {card.total}
          {card.unit ? <span className="ml-1 text-[13px] font-normal text-muted">{card.unit}</span> : null}
        </span>
      </div>
      {card.rows.map((r) => {
        const alert = r.alert === "rupture" ? "text-danger" : r.alert ? "text-wait" : "";
        return (
          <div key={r.location} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[13px]">
              <span>{r.location}</span>
              <strong className={`num font-semibold ${alert}`}>
                {r.qty}
                {r.alert ? ` · ${r.alert}` : ""}
              </strong>
            </div>
            <div className="h-2 rounded bg-track" aria-hidden>
              <div
                className={`h-2 rounded ${r.alert ? "bg-wait-bar" : "bg-accent"}`}
                style={{ width: `${Math.max(r.ratio * 100, r.qty > 0 ? 3 : 0)}%` }}
              />
            </div>
          </div>
        );
      })}
      {card.rows.length === 0 && <p className="text-[13px] text-muted">Aucun stock dans les emplacements.</p>}
    </section>
  );
}

// ------------------------------------------------------------------ liste
function Liste({ card, ctx }: { card: Extract<Card, { type: "liste" }>; ctx: Ctx }) {
  const [all, setAll] = useState(false);
  const rows = all ? card.rows : card.rows.slice(0, 8);
  return (
    <section aria-label={card.title} className={`${shell} px-[18px] py-3.5`}>
      <Header title={card.title} right={card.subtitle ? <span className="shrink-0">{card.subtitle}</span> : null} />
      {card.rows.length === 0 ? (
        <p className="pt-3 text-[14px] text-muted">{card.empty || "Rien à afficher."}</p>
      ) : (
        <ul className="mt-2">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
              <div className="min-w-0">
                <div className="truncate text-[14px]">{r.primary}</div>
                {(r.secondary || r.extra) && (
                  <div className="truncate text-[12px] text-muted">{[r.secondary, r.extra].filter(Boolean).join(" · ")}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {r.value && <span className={`num text-[14px] font-semibold ${tone(r.tone)}`}>{r.value}</span>}
                {r.action && <ActionButton a={r.action} ctx={ctx} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {card.rows.length > 8 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1 min-h-[44px] text-[13px] font-semibold text-accent">
          {all ? "Réduire" : `Voir tout (${card.rows.length})`}
        </button>
      )}
      {card.footer && <div className="num pt-2 text-right text-[13px] text-ink-2">{card.footer}</div>}
    </section>
  );
}

// ------------------------------------------------------------------ confirmation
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
    <section aria-label={card.title} className={`${shell} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-[18px] py-3.5">
        <span className="flex min-w-0 items-center gap-2 text-[14px]">
          <span className="h-4 w-4 shrink-0 rounded bg-done-bar" aria-hidden />
          <strong className="font-semibold">{card.title}</strong>
        </span>
        {shown === "confirmed" ? (
          <Pill kind="done">Confirmé</Pill>
        ) : shown === "cancelled" ? (
          <Pill kind="off">Annulé</Pill>
        ) : (
          <Pill>À confirmer</Pill>
        )}
      </div>
      <div className="px-[18px] pb-2.5 pt-1">
        {card.lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_44px_88px] gap-2 border-b border-line py-2.5 text-[14px] sm:grid-cols-[minmax(0,1fr)_52px_110px]">
            <span className="break-words">{l.label}</span>
            <span className="num text-right text-ink-2">× {l.qty}</span>
            <span className="num text-right">{l.amount}</span>
          </div>
        ))}
        {card.notes.map((n, i) => (
          <p key={i} className="py-1 text-[14px] leading-relaxed text-ink-2">
            {n}
          </p>
        ))}
        {card.more > 0 && <p className="py-1 text-[13px] text-muted">… et {card.more} ligne(s) de plus.</p>}
        {card.totals && (
          <>
            <div className="num flex justify-between pb-0.5 pt-2.5 text-[13px] text-muted">
              <span>Total HT · TVA 19,25 %</span>
              <span>
                {card.totals.ht} · {card.totals.tva}
              </span>
            </div>
            <div className="num flex justify-between pb-1 pt-1.5 text-[17px] font-semibold">
              <span>{card.totals.estimate ? "Total TTC estimé" : "Total TTC"}</span>
              <span>{card.totals.ttc}</span>
            </div>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line px-3.5 py-3 sm:gap-2.5 sm:px-[18px]">
        <button
          type="button"
          disabled={off}
          onClick={() => act("confirmed", "Oui, je confirme.")}
          className="min-h-[44px] rounded-[10px] bg-accent-btn px-4 text-[14px] font-semibold text-white disabled:opacity-50 sm:px-[18px]"
        >
          {card.confirm_label}
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => ctx.onEdit("Modifie : ")}
          className="min-h-[44px] rounded-[10px] border border-line-strong px-3.5 text-[14px] disabled:opacity-50 sm:px-[18px]"
        >
          Modifier
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => act("cancelled", "Non, annule.")}
          className="min-h-[44px] rounded-[10px] px-3 text-[14px] text-muted disabled:opacity-50 sm:px-[18px]"
        >
          Annuler
        </button>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ suivi de vente
function Suivi({ card, ctx }: { card: Extract<Card, { type: "suivi" }>; ctx: Ctx }) {
  return (
    <section aria-label={`Suivi de la vente : ${card.title}`} className={`${shell} flex flex-col gap-3.5 px-[18px] py-4`}>
      <div className="flex items-baseline justify-between gap-3 text-[14px]">
        <strong className="font-semibold">{card.title}</strong>
        <span className="num shrink-0 text-muted">{card.amount}</span>
      </div>
      <ol className="grid grid-cols-5 gap-2">
        {card.steps.map((s) => (
          <li key={s.label} className="flex flex-col gap-1.5" aria-current={s.state === "current" ? "step" : undefined}>
            <div
              className={`h-[5px] rounded ${s.state === "done" ? "bg-done-bar" : s.state === "current" ? "bg-wait-bar" : "bg-track"}`}
            />
            <span
              className={`break-words text-[11px] leading-tight sm:text-[12px] ${
                s.state === "done" ? "text-done" : s.state === "current" ? "font-semibold text-wait" : "text-muted"
              }`}
            >
              {s.label}
              <span className="sr-only">{s.state === "done" ? " : fait" : s.state === "current" ? " : en cours" : " : à venir"}</span>
            </span>
          </li>
        ))}
      </ol>
      {(card.info || (card.actions.length > 0 && !ctx.suppressActions)) && (
        <div className="flex flex-col gap-3 rounded-[10px] bg-bubble/60 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          {card.info && <span className="text-[14px] leading-snug">{card.info}</span>}
          {card.actions.length > 0 && !ctx.suppressActions && (
            <div className="flex shrink-0 flex-wrap gap-2">
              {card.actions.map((a) => (
                <ActionButton key={a.label} a={a} ctx={ctx} />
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
  return (
    <section aria-label={card.title} className={`${shell} flex flex-col gap-3 px-[18px] py-4`}>
      <div className="flex justify-between text-[14px]">
        <strong className="font-semibold">{card.title}</strong>
        <span className="num text-muted">
          {card.done} / {card.total}
        </span>
      </div>
      <div className="h-[5px] rounded bg-track" aria-hidden>
        <div className="h-[5px] rounded bg-done-bar" style={{ width: `${card.total ? (card.done / card.total) * 100 : 0}%` }} />
      </div>
      <ol className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {card.steps.map((s, i) => (
          <li key={s.key} className={`flex items-center gap-2.5 text-[13px] ${s.state === "current" ? "text-wait" : s.state === "todo" ? "text-muted" : "text-ink"}`}>
            <span
              className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                s.state === "done"
                  ? "bg-done-bar text-[#0E1A14]"
                  : s.state === "current"
                    ? "bg-wait-bar text-[#1A1206]"
                    : s.state === "error"
                      ? "bg-danger text-white"
                      : "border border-line-strong text-muted"
              }`}
            >
              {s.state === "done" ? <Check size={12} weight="bold" aria-hidden /> : s.state === "error" ? <Warning size={12} weight="bold" aria-hidden /> : i + 1}
            </span>
            <span>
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
    <section aria-label={card.title} role="alert" className={`${shell} flex gap-3 px-[18px] py-3.5`}>
      <WarningCircle size={22} className="mt-0.5 shrink-0 text-danger" aria-hidden />
      <div className="flex flex-col gap-1">
        <strong className="text-[14px] font-semibold">{card.title}</strong>
        <p className="text-[14px] leading-relaxed text-ink-2">{card.text}</p>
        {card.hint && <p className="text-[13px] text-muted">{card.hint}</p>}
      </div>
    </section>
  );
}

export function CardView({ card, ctx }: { card: Card; ctx: Ctx }) {
  switch (card.type) {
    case "chiffres":
      return <Chiffres card={card} />;
    case "stock":
      return <Stock card={card} />;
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
