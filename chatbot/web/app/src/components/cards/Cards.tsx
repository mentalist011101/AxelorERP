import { useRef, useState } from "react";
import { Check, WarningCircle } from "@phosphor-icons/react";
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

// Tableaux à fil : bordure 1 px, en-tête sur la surface, lignes séparées à 5 %, chiffres à droite.
const shell = "overflow-hidden rounded-[10px] border border-line-btn";
const head = "bg-surface text-[11.5px] text-muted border-b border-line";
const TONE: Record<string, string> = { done: "text-ok", wait: "text-warn", alert: "text-err" };
const tone = (t: Tone) => (t ? TONE[t] : "text-ink");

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
      className={`underline-offset-[3px] decoration-line-2 hover:underline ${className}`}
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

export function Button({
  a,
  ctx,
  kind = "line",
}: {
  a: Action;
  ctx: Ctx;
  kind?: "primary" | "line" | "link";
}) {
  const [sent, setSent] = useState(false);
  const once = useRef(false);
  const cls =
    kind === "primary"
      ? "h-8 bg-btn px-3 text-btn-ink font-medium"
      : kind === "line"
        ? "h-7 border border-line-btn px-2.5 text-ink-2 hover:bg-raised"
        : "h-7 px-2 text-ink-3 hover:text-ink";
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
      className={`shrink-0 rounded-[7px] text-[12.5px] transition-colors duration-150 ease-out disabled:opacity-50 ${cls}`}
    >
      {a.label}
    </button>
  );
}

function Title({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-3.5 pb-2.5 pt-3">
      <span className="min-w-0 truncate text-[14px] font-medium text-ink">{children}</span>
      {right && <span className="shrink-0 text-[11.5px] text-muted">{right}</span>}
    </div>
  );
}

function Gauge({ ratio, low }: { ratio: number; low: boolean }) {
  return (
    <span className="block h-[3px] w-14 rounded-sm bg-gauge" aria-hidden>
      <span
        className={`block h-[3px] rounded-sm ${low ? "bg-warn-bar" : "bg-gauge-on"}`}
        style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 6 : 0)}%` }}
      />
    </span>
  );
}

// ------------------------------------------------------------------ chiffres clés : tuiles séparées par des fils
function Chiffres({ card }: { card: Extract<Card, { type: "chiffres" }> }) {
  return (
    <section aria-label={card.title} className={shell}>
      <Title right={[card.date, card.unit && `en ${card.unit}`].filter(Boolean).join(" · ")}>{card.title}</Title>
      <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3">
        {card.items.map((it) => (
          <div key={it.label} className="bg-bg px-3.5 py-3">
            <div className="truncate text-[11.5px] text-muted">{it.label}</div>
            <div className={`num mt-1 text-[22px] font-medium leading-tight tracking-[-0.02em] ${it.tone === "wait" ? "text-warn" : "text-ink"}`}>
              {it.value}
            </div>
          </div>
        ))}
        {card.items.length % 3 !== 0 && <div className="hidden bg-bg sm:block" style={{ gridColumn: `span ${3 - (card.items.length % 3)}` }} />}
        {card.items.length % 2 !== 0 && <div className="bg-bg sm:hidden" />}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ stock par emplacement
function Stock({ card, ctx }: { card: Extract<Card, { type: "stock" }>; ctx: Ctx }) {
  const [code, name] = card.title.split(" – ");
  const cols = "grid grid-cols-[minmax(0,1fr)_56px_56px_96px] items-center gap-2 px-3.5 sm:grid-cols-[minmax(0,1fr)_90px_90px_120px]";
  const future = card.rows.reduce((s, r) => s + (Number(r.future) || 0), 0);
  return (
    <section aria-label={`Stock ${card.title}`} className={shell}>
      <Title right={card.unit}>
        <Opener r={card.ref} ctx={ctx}>
          {name || card.title}
        </Opener>
      </Title>
      <div className={`${cols} ${head} border-t py-2`}>
        <span>Emplacement</span>
        <span className="text-right">Actuel</span>
        <span className="text-right">Prévu</span>
        <span className="text-right">Niveau</span>
      </div>
      {card.rows.map((r) => {
        const low = Boolean(r.alert);
        return (
          <div key={r.location} className={`${cols} min-h-[40px] border-b border-line-soft py-2`}>
            <span className="truncate">{r.location}</span>
            <span className={`num text-right ${r.alert === "rupture" ? "text-err" : ""}`}>{r.qty}</span>
            <span className="num text-right text-ink-3">{r.future ?? "–"}</span>
            <span className="flex items-center justify-end gap-2">
              <Gauge ratio={r.ratio} low={low} />
              <span className={`w-9 text-[12px] ${low ? "text-warn" : "text-muted"}`}>
                {r.alert === "rupture" ? "rupture" : low ? "faible" : "ok"}
              </span>
            </span>
          </div>
        );
      })}
      {card.rows.length === 0 && <p className="px-3.5 py-3 text-[13px] text-muted">Aucun stock dans les emplacements.</p>}
      <div className={`${cols} bg-surface py-2.5 font-medium`}>
        <span className="truncate">
          Total · <span className="font-mono text-[12px] font-normal text-ink-3">{code}</span>
        </span>
        <span className="num text-right">{card.total}</span>
        <span className="num text-right text-ink-3">{future || "–"}</span>
        <span />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ liste (articles, factures, mouvements…)
function Liste({ card, ctx }: { card: Extract<Card, { type: "liste" }>; ctx: Ctx }) {
  const [all, setAll] = useState(false);
  const rows = all ? card.rows : card.rows.slice(0, 8);
  return (
    <section aria-label={card.title} className={shell}>
      <Title right={card.subtitle}>{card.title}</Title>
      {card.rows.length === 0 ? (
        <p className="border-t border-line px-3.5 py-3 text-[13px] text-muted">{card.empty || "Rien à afficher."}</p>
      ) : (
        <ul className="border-t border-line">
          {rows.map((r, i) => (
            <li key={i} className="flex min-h-[40px] items-center justify-between gap-3 border-b border-line-soft px-3.5 py-2 last:border-0">
              <div className="min-w-0">
                <div className="truncate">
                  <Opener r={r.ref} ctx={ctx}>
                    <CodeName text={r.primary} />
                  </Opener>
                </div>
                {(r.secondary || r.extra) && (
                  <div className="truncate text-[12px] text-muted">{[r.secondary, r.extra].filter(Boolean).join(" · ")}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {r.value && <span className={`num text-right ${tone(r.tone)}`}>{r.value}</span>}
                {r.action && <Button a={r.action} ctx={ctx} kind="link" />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {card.rows.length > 8 && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="h-8 w-full border-t border-line px-3.5 text-left text-[12.5px] text-ink-3 hover:text-ink"
        >
          {all ? "Réduire" : `Voir tout (${card.rows.length})`}
        </button>
      )}
      {card.footer && (
        <div className="num border-t border-line bg-surface px-3.5 py-2.5 text-right font-medium">{card.footer}</div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ confirmation
function Badge({ state }: { state: "idle" | "confirmed" | "cancelled" }) {
  const cls =
    state === "idle" ? "border-warn-line text-warn" : state === "confirmed" ? "border-line-2 text-ok" : "border-line-2 text-muted";
  return (
    <span className={`shrink-0 rounded-[5px] border px-1.5 py-px text-[11.5px] ${cls}`}>
      {state === "idle" ? "À confirmer" : state === "confirmed" ? "Confirmé" : "Annulé"}
    </span>
  );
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
  const cols = "grid grid-cols-[minmax(0,1fr)_48px_96px] gap-2 px-3.5 sm:grid-cols-[minmax(0,1fr)_64px_120px]";
  return (
    <section aria-label={card.title} className={shell}>
      <div className="flex items-center justify-between gap-3 px-3.5 pb-2.5 pt-3">
        <span className="min-w-0 text-[14px] font-medium">{card.title}</span>
        <Badge state={shown} />
      </div>
      {card.lines.length > 0 && (
        <>
          <div className={`${cols} ${head} border-t py-2`}>
            <span>Article</span>
            <span className="text-right">Qté</span>
            <span className="text-right">Montant</span>
          </div>
          {card.lines.map((l, i) => (
            <div key={i} className={`${cols} min-h-[40px] items-center border-b border-line-soft py-2`}>
              <span className="break-words">
                <CodeName text={l.label} />
              </span>
              <span className="num text-right text-ink-3">{l.qty}</span>
              <span className="num text-right">{l.amount}</span>
            </div>
          ))}
        </>
      )}
      {(card.notes.length > 0 || card.more > 0) && (
        <div className="border-t border-line px-3.5 py-2.5">
          {card.notes.map((n, i) => (
            <p key={i} className="py-0.5 leading-relaxed text-ink-2">
              {n}
            </p>
          ))}
          {card.more > 0 && <p className="py-0.5 text-[12px] text-muted">… et {card.more} ligne(s) de plus.</p>}
        </div>
      )}
      {card.totals && (
        <>
          <div className="num flex justify-between border-t border-line-soft px-3.5 py-2 text-[12.5px] text-ink-3">
            <span>Total HT · TVA 19,25 %</span>
            <span>
              {card.totals.ht} · {card.totals.tva}
            </span>
          </div>
          <div className="num flex justify-between bg-surface px-3.5 py-2.5 font-medium">
            <span>{card.totals.estimate ? "Total TTC estimé" : "Total TTC"}</span>
            <span>{card.totals.ttc}</span>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-3.5 py-3">
        <button
          type="button"
          disabled={off}
          onClick={() => act("confirmed", "Oui, je confirme.")}
          className="h-8 rounded-[7px] bg-btn px-3.5 text-[13px] font-medium text-btn-ink disabled:opacity-40"
        >
          {card.confirm_label}
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => ctx.onEdit("Modifie : ")}
          className="h-8 rounded-[7px] border border-line-btn px-3 text-[13px] text-ink-2 hover:bg-raised disabled:opacity-40"
        >
          Modifier
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => act("cancelled", "Non, annule.")}
          className="h-8 px-2 text-[13px] text-ink-3 hover:text-ink disabled:opacity-40"
        >
          Annuler
        </button>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ suivi de vente : 5 étapes, pastilles de 6 px
type StepItem = { label: string; state: "done" | "current" | "todo" };
const STEP_TEXT = { done: "text-ok", current: "text-warn", todo: "text-faint" };
const STEP_DOT = { done: "bg-ok", current: "bg-warn-bar", todo: "bg-gauge" };

export function Steps({ steps, vertical = false }: { steps: StepItem[]; vertical?: boolean }) {
  if (vertical)
    return (
      <ol className="flex flex-col">
        {steps.map((s) => (
          <li key={s.label} className="flex h-7 items-center gap-2.5 text-[12.5px]" aria-current={s.state === "current" ? "step" : undefined}>
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STEP_DOT[s.state]}`} aria-hidden />
            <span className={s.state === "todo" ? "text-ink-3" : "text-ink-2"}>{s.label}</span>
            <span className={`ml-auto text-[12px] ${STEP_TEXT[s.state]}`}>
              {s.state === "done" ? "fait" : s.state === "current" ? "en cours" : "à venir"}
            </span>
          </li>
        ))}
      </ol>
    );
  return (
    <ol className="flex items-center gap-1.5">
      {steps.map((s, i) => (
        <li key={s.label} className="flex min-w-0 flex-1 items-center gap-1.5" aria-current={s.state === "current" ? "step" : undefined}>
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.state === "done" ? "bg-ok" : s.state === "current" ? "bg-warn-bar" : "bg-gauge"}`}
            aria-hidden
          />
          <span
            className={`truncate text-[12px] ${s.state === "done" ? "text-ok" : s.state === "current" ? "text-warn" : "text-faint"}`}
          >
            {s.label}
            <span className="sr-only">{s.state === "done" ? " : fait" : s.state === "current" ? " : en cours" : " : à venir"}</span>
          </span>
          {i < steps.length - 1 && <span className="hidden h-px min-w-2 flex-1 bg-line sm:block" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

function Suivi({ card, ctx }: { card: Extract<Card, { type: "suivi" }>; ctx: Ctx }) {
  const show = card.actions.length > 0 && !ctx.suppressActions;
  return (
    <section aria-label={`Suivi de la vente : ${card.title}`} className={shell}>
      <Title right={<span className="num">{card.amount}</span>}>
        <Opener r={card.ref} ctx={ctx}>
          {card.title}
        </Opener>
      </Title>
      <div className="border-t border-line px-3.5 py-3">
        <Steps steps={card.steps} />
      </div>
      {(card.info || show) && (
        <div className="flex flex-col gap-2.5 border-t border-line bg-surface px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          {card.info && <span className="leading-snug text-ink-2">{card.info}</span>}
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
  return (
    <section aria-label={card.title} className={shell}>
      <Title right={<span className="num">{card.done} / {card.total}</span>}>{card.title}</Title>
      <ol className="border-t border-line">
        {card.steps.map((s, i) => (
          <li key={s.key} className="flex min-h-[36px] items-center gap-2.5 border-b border-line-soft px-3.5 py-1.5 last:border-0">
            <span className="num w-4 shrink-0 text-right text-[11.5px] text-faint">{i + 1}</span>
            <span className={`flex-1 ${s.state === "todo" ? "text-ink-3" : "text-ink"}`}>{s.label}</span>
            <span
              className={`flex items-center gap-1 text-[12px] ${
                s.state === "done" ? "text-ok" : s.state === "current" ? "text-warn" : s.state === "error" ? "text-err" : "text-muted"
              }`}
            >
              {s.state === "done" && <Check size={12} aria-hidden />}
              {s.state === "done" ? "en place" : s.state === "current" ? "en cours" : s.state === "error" ? "erreur" : s.detail || "à faire"}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------------ erreur : la couleur sur le texte seulement
function Erreur({ card }: { card: Extract<Card, { type: "erreur" }> }) {
  return (
    <section aria-label={card.title} role="alert" className={`${shell} flex gap-2.5 px-3.5 py-3`}>
      <WarningCircle size={16} className="mt-0.5 shrink-0 text-err" aria-hidden />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-err">{card.title}</span>
        <p className="leading-relaxed text-ink-2">{card.text}</p>
        {card.hint && <p className="text-[12.5px] text-muted">{card.hint}</p>}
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
