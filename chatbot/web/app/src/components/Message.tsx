import { Fragment, useState } from "react";
import { CaretRight, Check, Copy, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import type { BotMsg } from "../types";
import { CardView, type Ctx } from "./cards/Cards";
import { Orb } from "./Orb";

/** Texte du modèle : **gras**, listes « - » et retours à la ligne. Rien d'autre n'est interprété (pas de HTML). */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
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
            <ul key={i} className="my-1 list-disc space-y-1 pl-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="my-1">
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

export function AssistantMessage({
  msg,
  ctx,
  busy,
  variant,
}: {
  msg: BotMsg;
  ctx: Ctx;
  busy: boolean;
  variant: "desktop" | "mobile";
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const thinking = busy && !msg.done;
  const time = new Date(msg.ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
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

  return (
    <article className="flex flex-col gap-3" aria-label="Réponse de l'assistant">
      <div className="flex items-center gap-2">
        <Orb size={26} thinking={thinking} />
        <div className="text-[12px] text-muted">
          <strong className="font-semibold text-ink">Assistant DLEC</strong> · {time}
          {thinking && <span className="sr-only"> : réfléchit</span>}
        </div>
      </div>
      {msg.status.map((s, i) => (
        <div key={i} className="flex items-center gap-1 text-[13px] text-muted">
          {s}
          <CaretRight size={12} aria-hidden />
        </div>
      ))}
      {msg.cards.map((c) => (
        <CardView
          key={c.id}
          card={c}
          ctx={{ ...ctx, suppressActions: msg.cards.some((x) => x.type === "confirmation") }}
        />
      ))}
      {msg.text && (
        <div className={`leading-[1.7] text-ink ${variant === "mobile" ? "text-[15px]" : "text-[15px] text-ink/90"}`}>
          <RichText text={msg.text} />
        </div>
      )}
      {msg.error && (
        <div role="alert" className="rounded-xl border border-line bg-panel px-4 py-3 text-[14px] text-ink-2">
          {msg.error}
        </div>
      )}
      {msg.done && msg.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {msg.suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={!ctx.live}
              onClick={() => ctx.onSend(q)}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-panel px-3 text-left text-[13px] shadow-soft disabled:opacity-60"
            >
              <span className="text-muted" aria-hidden>
                ↳
              </span>
              {q}
            </button>
          ))}
        </div>
      )}
      {msg.done && msg.text && (
        <div className="flex gap-1">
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
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-bubble"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
          {canSpeak && (
            <button
              type="button"
              aria-label={speaking ? "Arrêter la lecture" : "Lire à voix haute"}
              onClick={speak}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-bubble"
            >
              {speaking ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export function UserMessage({ text, variant }: { text: string; variant: "desktop" | "mobile" }) {
  return (
    <div
      className={`max-w-[85%] self-end whitespace-pre-wrap bg-bubble px-4 py-3 text-[15px] leading-normal shadow-soft sm:max-w-[520px] ${
        variant === "mobile" ? "rounded-[18px_18px_4px_18px]" : "rounded-[14px]"
      }`}
    >
      {text}
    </div>
  );
}
