import { Fragment, useState } from "react";
import { ArrowRight, CaretDown, Check, Copy, Info, SpeakerHigh, SpeakerSlash, WarningCircle } from "@phosphor-icons/react";
import type { Action, BotMsg, Step } from "../types";
import { CardView, type Ctx } from "./cards/Cards";
import { Orb } from "./Orb";

/** Texte du modèle : **gras**, listes « - » et retours à la ligne. Rien d'autre n'est interprété (pas de HTML). */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <span key={i} className="text-ink">
          {part.slice(2, -2)}
        </span>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={i} className="my-1 list-disc space-y-0.5 pl-5 marker:text-faint">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="my-1 first:mt-0 last:mb-0">
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

const plain = (t: string) => t.replace(/\*\*/g, "").replace(/^\s*[-*•]\s+/gm, "");
const secs = (ms: number) =>
  ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s`;

/** Ligne de trace (12 px, tertiaire) : orbe, coche, étape, durée. Plusieurs étapes se replient. */
function Trace({ msg, running }: { msg: BotMsg; running: boolean }) {
  const [open, setOpen] = useState(false);
  const steps = msg.steps;
  const pending = msg.pending;
  const total = steps.reduce((s, x) => s + (x.ms || 0), 0);
  const time = new Date(msg.ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const mark = (s: Step) =>
    s.ok === false ? <WarningCircle size={12} aria-hidden /> : <Check size={12} aria-hidden />;
  let line: React.ReactNode;
  if (running) {
    line = (
      <>
        {steps.length > 0 && (
          <span className="text-muted">
            {steps.length} étape{steps.length > 1 ? "s" : ""} ·
          </span>
        )}
        <span className="shimmer">{pending || (steps.length ? "Rédaction de la réponse" : "Réflexion")}</span>
      </>
    );
  } else if (steps.length === 1) {
    line = (
      <>
        {mark(steps[0])}
        <span>{steps[0].label}</span>
        <span className="text-sep">·</span>
        <span className="num">{secs(steps[0].ms || 0)}</span>
      </>
    );
  } else if (steps.length > 1) {
    line = (
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-[5px] hover:text-ink-3"
      >
        <Check size={12} aria-hidden />
        {steps.length} étapes
        <span className="text-sep">·</span>
        <span className="num">{secs(total)}</span>
        <CaretDown size={11} className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
    );
  } else {
    line = <span className="num">{time}</span>;
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="flex h-4 items-center gap-2 text-[12px] text-muted">
        <Orb size={16} thinking={running} />
        {line}
        {running && <span className="sr-only">L'assistant travaille</span>}
      </div>
      {open && steps.length > 1 && (
        <ul className="ml-6 flex flex-col gap-1 text-[12px] text-muted">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-1.5">
              {mark(s)}
              {s.label}
              <span className="text-sep">·</span>
              <span className="num">{secs(s.ms || 0)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Suites possibles : la première en bouton bordé de 28 px, les suivantes en liens texte. */
function Suggestions({ items, ctx }: { items: Action[]; ctx: Ctx }) {
  const go = (a: Action) => (a.prefill ? ctx.onEdit(a.message) : ctx.onSend(a.message));
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((a, i) => (
        <button
          key={a.label}
          type="button"
          disabled={!ctx.live}
          onClick={() => go(a)}
          className={`flex h-7 items-center gap-1.5 rounded-[7px] text-[12.5px] transition-colors duration-150 ease-out disabled:opacity-50 ${
            i === 0 ? "border border-line-btn px-2.5 text-ink-2 hover:bg-raised" : "px-2.5 text-ink-3 hover:text-ink"
          }`}
        >
          {i === 0 && <ArrowRight size={13} className="text-ink-3" aria-hidden />}
          {a.label}
        </button>
      ))}
    </div>
  );
}

export function AssistantMessage({ msg, ctx, running }: { msg: BotMsg; ctx: Ctx; running: boolean }) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const speak = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(plain(msg.text));
    u.lang = "fr-FR";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const iconBtn = "flex h-7 w-7 items-center justify-center rounded-[6px] text-muted hover:bg-raised hover:text-ink-2";
  return (
    <article className="rise flex flex-col gap-3" aria-label="Réponse de l'assistant">
      <Trace msg={msg} running={running} />
      {msg.cards.map((c) => (
        <CardView key={c.id} card={c} ctx={{ ...ctx, suppressActions: msg.cards.some((x) => x.type === "confirmation") }} />
      ))}
      {msg.text && (
        <div className="text-[14px] leading-[1.7] text-ink-2">
          <RichText text={msg.text} />
        </div>
      )}
      {msg.note && (
        <p className="flex items-center gap-1.5 text-[12px] text-muted">
          <Info size={13} className="shrink-0" aria-hidden />
          {msg.note}
        </p>
      )}
      {msg.error && (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] text-ink-3">
          <WarningCircle size={14} className="mt-[3px] shrink-0 text-err" aria-hidden />
          {msg.error}
        </p>
      )}
      {msg.done && msg.suggestions.length > 0 && <Suggestions items={msg.suggestions} ctx={ctx} />}
      {msg.done && msg.text && (
        <div className="msg-actions -ml-1 -mt-1 flex gap-0.5">
          <button
            type="button"
            aria-label={copied ? "Copié" : "Copier la réponse"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(plain(msg.text));
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                /* presse-papiers refusé */
              }
            }}
            className={iconBtn}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
          </button>
          {canSpeak && (
            <button type="button" aria-label={speaking ? "Arrêter la lecture" : "Lire à voix haute"} onClick={speak} className={iconBtn}>
              {speaking ? <SpeakerSlash size={15} /> : <SpeakerHigh size={15} />}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export function UserMessage({ text }: { text: string }) {
  return (
    <div className="rise max-w-[75%] self-end whitespace-pre-wrap break-words rounded-[10px] bg-raised px-[13px] py-2 text-[14px] leading-normal text-ink">
      {text}
    </div>
  );
}
