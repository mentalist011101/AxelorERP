import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, CaretDown, Check, Microphone, MicrophoneSlash, Plus, Stop, Storefront, Warehouse, Buildings } from "@phosphor-icons/react";
import type { Command } from "../types";

const MAX = 2000;
const LINE = 21; // px, interligne du champ
export const CONTEXTS = [
  { key: "boutique", label: "Boutique", Icon: Storefront },
  { key: "reserve", label: "Réserve", Icon: Warehouse },
  { key: "societe", label: "Toute la société", Icon: Buildings },
] as const;
export type ContextKey = (typeof CONTEXTS)[number]["key"];

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function speechCtor(): (new () => SpeechRec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export type ComposerHandle = { fill: (text: string) => void };

type Props = {
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  commands: Command[];
  context: ContextKey;
  onContext: (c: ContextKey) => void;
  mobile?: boolean;
};

export const Composer = forwardRef<ComposerHandle, Props>(function Composer(
  { onSend, onStop, busy, commands, context, onContext, mobile = false },
  ref,
) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [menu, setMenu] = useState<null | "ctx">(null);
  const [pick, setPick] = useState(0);
  const [slashOff, setSlashOff] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<SpeechRec | null>(null);
  const Speech = speechCtor();

  const fill = (t: string) => {
    setText(t);
    setSlashOff(true);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(t.length, t.length);
    });
  };
  useImperativeHandle(ref, () => ({ fill }));

  // deux lignes au départ, jusqu'à huit
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, LINE * 2 + 16), LINE * 8 + 16)}px`;
  }, [text]);

  const slash = !slashOff && /^\/\S*$/.test(text) ? text.slice(1).toLowerCase() : null;
  const found = slash === null ? [] : commands.filter((c) => c.cmd.slice(1).startsWith(slash) || c.label.toLowerCase().includes(slash));
  useEffect(() => setPick(0), [slash]);

  const send = () => {
    const t = text.trim();
    if (!t || busy) return;
    onSend(t);
    setText("");
    setSlashOff(false);
  };

  const choose = (c: Command) => {
    // une question complète part directement ; un début de phrase attend la suite
    if (/[?]$/.test(c.text) && !busy) {
      onSend(c.text);
      setText("");
      setSlashOff(false);
    } else fill(c.text);
  };

  const toggleMic = () => {
    if (!Speech) return;
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new Speech();
    r.lang = "fr-FR";
    r.interimResults = true;
    r.continuous = false;
    const base = text ? text.trimEnd() + " " : "";
    r.onresult = (e) => {
      let said = "";
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      setText((base + said).slice(0, MAX));
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  const examples = commands.slice(0, 3).map((c) => c.cmd).join(", ");
  const placeholder = mobile ? "Demandez, ou tapez /" : `Demandez, ou tapez / pour une action${examples ? ` : ${examples}` : ""}`;
  const current = CONTEXTS.find((c) => c.key === context) || CONTEXTS[2];
  const ghost = "flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-ink-3 hover:bg-raised hover:text-ink-2";
  const hasText = Boolean(text.trim());

  return (
    <form
      className="relative w-full rounded-[12px] border border-line-2 bg-field shadow-soft transition-shadow duration-150 ease-out focus-within:shadow-focus"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      {found.length > 0 && (
        <div
          role="listbox"
          aria-label="Actions"
          className="rise absolute bottom-full left-0 z-20 mb-2 w-[280px] max-w-full overflow-hidden rounded-[10px] border border-line-2 bg-side p-1 shadow-soft"
        >
          {found.map((c, i) => (
            <button
              key={c.cmd}
              type="button"
              role="option"
              aria-selected={i === pick}
              onMouseEnter={() => setPick(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(c)}
              className={`flex h-8 w-full items-center gap-2.5 rounded-[6px] px-2 text-left text-[13px] ${i === pick ? "bg-raised text-ink" : "text-ink-2"}`}
            >
              <span className="w-[86px] shrink-0 font-mono text-[11.5px] text-muted">{c.cmd}</span>
              <span className="truncate">{c.label}</span>
            </button>
          ))}
        </div>
      )}
      <label htmlFor="composer" className="sr-only">
        Message
      </label>
      <textarea
        id="composer"
        ref={area}
        rows={2}
        maxLength={MAX}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          if (!e.target.value) setSlashOff(false);
        }}
        onKeyDown={(e) => {
          if (found.length) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setPick((p) => (p + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
              return;
            }
            if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
              e.preventDefault();
              choose(found[pick] || found[0]);
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setSlashOff(true);
              return;
            }
          }
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        className="block w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-[14px] leading-[21px] text-ink outline-none placeholder:text-faint focus-visible:shadow-none focus-visible:outline-none"
      />
      <div className="flex items-center gap-1 px-2 pb-2 pt-1.5">
        <button type="button" disabled aria-label="Joindre un fichier (bientôt disponible)" title="Bientôt disponible" className={`${ghost} disabled:opacity-50`}>
          <Plus size={15} aria-hidden />
        </button>
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menu === "ctx"}
            aria-label={`Contexte : ${current.label}`}
            onClick={() => setMenu(menu ? null : "ctx")}
            className="flex h-[26px] items-center gap-1.5 rounded-[6px] border border-line-btn px-2 text-[12px] text-ink-2 hover:bg-raised"
          >
            <current.Icon size={12} className="text-ink-3" aria-hidden />
            {current.label}
            <CaretDown size={11} className="text-muted" aria-hidden />
          </button>
          {menu === "ctx" && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} aria-hidden />
              <div role="menu" className="rise absolute bottom-full left-0 z-20 mb-2 w-[200px] rounded-[10px] border border-line-2 bg-side p-1 shadow-soft">
                {CONTEXTS.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={c.key === context}
                    onClick={() => {
                      onContext(c.key);
                      setMenu(null);
                      area.current?.focus();
                    }}
                    className="flex h-8 w-full items-center gap-2 rounded-[6px] px-2 text-left text-[13px] text-ink-2 hover:bg-raised"
                  >
                    <c.Icon size={14} className="text-ink-3" aria-hidden />
                    <span className="flex-1">{c.label}</span>
                    {c.key === context && <Check size={13} className="text-ink-3" aria-hidden />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {!mobile && (
          <span className="ml-auto pr-1.5 text-[11.5px] text-faint">
            <span className="font-mono">↵</span> envoyer · <span className="font-mono">⇧↵</span> ligne
          </span>
        )}
        {Speech && (
          <button
            type="button"
            onClick={toggleMic}
            aria-label={listening ? "Arrêter la dictée" : "Dicter"}
            aria-pressed={listening}
            className={`${ghost} ${mobile ? "ml-auto" : ""} ${listening ? "bg-raised text-ink" : ""}`}
          >
            {listening ? <MicrophoneSlash size={15} /> : <Microphone size={15} />}
          </button>
        )}
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Arrêter la réponse"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-raised text-ink-2 hover:text-ink ${!Speech && mobile ? "ml-auto" : ""}`}
          >
            <Stop size={12} weight="fill" aria-hidden />
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Envoyer"
            disabled={!hasText}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] transition-colors duration-150 ease-out ${
              hasText ? "bg-btn text-btn-ink" : "bg-raised text-muted"
            } ${!Speech && mobile ? "ml-auto" : ""}`}
          >
            <ArrowUp size={14} weight="bold" aria-hidden />
          </button>
        )}
      </div>
    </form>
  );
});
