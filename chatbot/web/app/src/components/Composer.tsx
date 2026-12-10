import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, Microphone, MicrophoneSlash } from "@phosphor-icons/react";

const MAX = 2000;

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

export const Composer = forwardRef<
  ComposerHandle,
  { onSend: (text: string) => void; busy: boolean; placeholder?: string; variant?: "desktop" | "mobile" }
>(function Composer({ onSend, busy, placeholder = "Demandez à votre boutique…", variant = "desktop" }, ref) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<SpeechRec | null>(null);
  const Speech = speechCtor();

  useImperativeHandle(ref, () => ({
    fill: (t: string) => {
      setText(t);
      requestAnimationFrame(() => {
        area.current?.focus();
        area.current?.setSelectionRange(t.length, t.length);
      });
    },
  }));

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const send = () => {
    const t = text.trim();
    if (!t || busy) return;
    onSend(t);
    setText("");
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

  const mobile = variant === "mobile";
  return (
    <form
      className={`flex w-full items-end gap-2 border border-line bg-field shadow-soft focus-within:border-accent ${
        mobile ? "rounded-[24px] py-2 pl-[18px] pr-2" : "rounded-[22px] py-1.5 pl-5 pr-2"
      }`}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor="composer" className="sr-only">
        Message
      </label>
      <textarea
        id="composer"
        ref={area}
        rows={1}
        maxLength={MAX}
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        className="min-h-[44px] flex-1 resize-none bg-transparent py-[11px] text-[15px] leading-[22px] outline-none placeholder:text-muted focus-visible:outline-none"
      />
      {Speech && (
        <button
          type="button"
          onClick={toggleMic}
          aria-label={listening ? "Arrêter la dictée" : "Dicter"}
          aria-pressed={listening}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            listening ? "bg-accent-btn text-white" : "text-ink-2 hover:bg-bubble"
          }`}
        >
          {listening ? <MicrophoneSlash size={20} /> : <Microphone size={20} />}
        </button>
      )}
      <button
        type="submit"
        aria-label="Envoyer"
        disabled={!text.trim() || busy}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-btn text-white disabled:bg-track disabled:text-muted"
      >
        <ArrowUp size={20} weight="bold" />
      </button>
    </form>
  );
});
