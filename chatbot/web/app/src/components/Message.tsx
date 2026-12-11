import { Fragment, useState } from "react";
import { ArrowRight, CaretDown, Check, Copy, Info, Pause, Play, SpeakerHigh, SpeakerSlash, WarningCircle } from "@phosphor-icons/react";
import type { Action, BotMsg, Step } from "../types";
import { speak as say, type Settings } from "../settings";
import { CardView, type Ctx } from "./cards/Cards";
import { Orb } from "./Orb";

/** Texte du modèle : **gras**, listes « - » et retours à la ligne. Rien d'autre n'est interprété (pas de HTML). */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <span key={i} className="font-semibold text-ink">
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

/** Ligne de trace (12 px) : orbe, coche, étape, durée. Plusieurs étapes se replient.
 *  Téléphone (maquette MobileChat) : orbe de 26 px et « Assistant DLEC · heure ». */
function Trace({ msg, running, mobile }: { msg: BotMsg; running: boolean; mobile: boolean }) {
  const [open, setOpen] = useState(false);
  const steps = msg.steps;
  const pending = msg.pending;
  const total = steps.reduce((s, x) => s + (x.ms || 0), 0);
  const time = new Date(msg.ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const mark = (s: Step) =>
    s.ok === false ? <WarningCircle size={12} className="text-err" aria-hidden /> : <Check size={12} className="text-ok" aria-hidden />;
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
        <span className="truncate">{steps[0].label}</span>
        <span className="text-sep">·</span>
        <span className="num shrink-0">{secs(steps[0].ms || 0)}</span>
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
        <Check size={12} className="text-ok" aria-hidden />
        {steps.length} étapes
        <span className="text-sep">·</span>
        <span className="num">{secs(total)}</span>
        <CaretDown size={11} className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
    );
  } else {
    line = mobile ? null : <span className="num">{time}</span>;
  }
  return (
    <div className="flex flex-col gap-1">
      <div className={`flex min-w-0 items-center gap-2 text-[12px] text-muted ${mobile ? "h-[26px]" : "h-4"}`}>
        <Orb size={mobile ? 26 : 16} thinking={running} />
        {mobile && (
          <span className="shrink-0">
            <span className="font-semibold text-ink">Assistant DLEC</span> · <span className="num">{time}</span>
            {line ? " ·" : ""}
          </span>
        )}
        {line}
        {running && <span className="sr-only">L'assistant travaille</span>}
      </div>
      {open && steps.length > 1 && (
        <ul className={`flex flex-col gap-1 text-[12px] text-muted ${mobile ? "ml-[34px]" : "ml-6"}`}>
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

/** Suites possibles : la première mise en avant, les suivantes en pastilles discrètes. */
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
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition duration-150 ease-out disabled:opacity-50 ${
            i === 0
              ? "border border-violet/30 bg-violet/10 font-medium text-violet hover:bg-violet/15"
              : "border border-line-btn bg-card text-ink-2 hover:text-ink"
          }`}
        >
          {i === 0 && <ArrowRight size={13} aria-hidden />}
          {a.label}
        </button>
      ))}
    </div>
  );
}

/** Pilule « Écouter » (maquette MobileChat) : bouton lecture, ondes animées pendant la lecture. */
function Listen({ speaking, onClick }: { speaking: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={speaking ? "Arrêter la lecture" : "Lire à voix haute"}
      className="flex items-center gap-2.5 rounded-full bg-card py-1.5 pl-1.5 pr-3.5 shadow-card"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet/15 text-violet">
        {speaking ? <Pause size={13} weight="fill" aria-hidden /> : <Play size={13} weight="fill" aria-hidden />}
      </span>
      <span className={`flex h-6 items-center gap-[3px] ${speaking ? "wave" : ""}`} aria-hidden>
        {[10, 18, 24, 14, 20, 8, 16, 22, 12].map((h, i) => (
          <span key={i} className={`w-[3px] rounded-full ${i % 3 === 1 ? "bg-violet" : "bg-[#b65cf0]"} ${speaking ? "" : "opacity-60"}`} style={{ height: h }} />
        ))}
      </span>
      <span className="text-[12px] text-muted">{speaking ? "Lecture…" : "Écouter"}</span>
    </button>
  );
}

export function AssistantMessage({
  msg,
  ctx,
  running,
  mobile = false,
  latest = false,
  voice,
  showSuggestions = true,
  speaking,
  onSpeak,
}: {
  msg: BotMsg;
  ctx: Ctx;
  running: boolean;
  mobile?: boolean;
  /** dernière réponse : sur téléphone, elle seule porte la pilule « Écouter » */
  latest?: boolean;
  voice: Pick<Settings, "voice" | "rate">;
  showSuggestions?: boolean;
  /** lecture en cours de ce message (lecture automatique comprise) */
  speaking: boolean;
  onSpeak: (on: boolean) => void;
}) {
  const [copied, setCopied] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const toggleSpeak = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      onSpeak(false);
      return;
    }
    if (say(plain(msg.text), voice, () => onSpeak(false))) onSpeak(true);
  };

  const iconBtn = "flex h-7 w-7 items-center justify-center rounded-[6px] text-muted hover:bg-raised hover:text-ink-2";
  const copy = (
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
  );
  return (
    <article className="rise flex flex-col gap-3" aria-label="Réponse de l'assistant">
      <Trace msg={msg} running={running} mobile={mobile} />
      {msg.cards.map((c) => (
        <CardView key={c.id} card={c} ctx={{ ...ctx, suppressActions: msg.cards.some((x) => x.type === "confirmation") }} />
      ))}
      {msg.text && (
        <div className={`leading-[1.65] text-ink-2 ${mobile ? "text-[15px]" : "text-[14.5px]"}`}>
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
      {msg.done && showSuggestions && msg.suggestions.length > 0 && <Suggestions items={msg.suggestions} ctx={ctx} />}
      {msg.done && msg.text && (
        mobile && (latest || speaking) ? (
          <div className="flex items-center gap-1">
            {canSpeak && <Listen speaking={speaking} onClick={toggleSpeak} />}
            {copy}
          </div>
        ) : (
          <div className="msg-actions -ml-1 -mt-1 flex gap-0.5">
            {copy}
            {canSpeak && (
              <button type="button" aria-label={speaking ? "Arrêter la lecture" : "Lire à voix haute"} onClick={toggleSpeak} className={iconBtn}>
                {speaking ? <SpeakerSlash size={15} /> : <SpeakerHigh size={15} />}
              </button>
            )}
          </div>
        )
      )}
    </article>
  );
}

export function UserMessage({ text, mobile = false }: { text: string; mobile?: boolean }) {
  return (
    <div
      className={`rise self-end whitespace-pre-wrap break-words rounded-[18px_18px_4px_18px] bg-card px-3.5 py-2.5 leading-[1.45] text-ink shadow-card ${
        mobile ? "max-w-[82%] text-[15px]" : "max-w-[75%] border border-line text-[14.5px]"
      }`}
    >
      {text}
    </div>
  );
}
