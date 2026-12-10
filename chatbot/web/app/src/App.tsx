import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, SidebarSimple } from "@phosphor-icons/react";
import { api, ApiError, chat } from "./api";
import { Composer, type ComposerHandle } from "./components/Composer";
import { AssistantMessage, UserMessage } from "./components/Message";
import { Orb } from "./components/Orb";
import { ACCENT, ShortcutIcon } from "./components/Icon";
import { Login, MobileHome, Sidebar, ThemeButton, Welcome } from "./components/Screens";
import { initialTheme, setTheme, type Theme } from "./theme";
import type { BotMsg, Msg, Profile, Recent, Shortcut } from "./types";

const DISCLAIMER = "L'assistant DLEC peut se tromper : les chiffres viennent d'Axelor, vérifiez avant une décision importante.";

function useMobile() {
  const q = "(max-width: 767px)";
  const [mobile, setMobile] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setMobile(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return mobile;
}

export default function App() {
  const mobile = useMobile();
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);
  const [started, setStarted] = useState(false); // téléphone : « Commencer » cliqué
  const [inChat, setInChat] = useState(false); // téléphone : conversation ouverte
  const [collapsed, setCollapsed] = useState(false);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [convId, setConvId] = useState<string | null>(null);
  const [title, setTitle] = useState("Nouvelle conversation");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const busyRef = useRef(false);
  const composer = useRef<ComposerHandle>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t);
    setThemeState(t);
  };

  const loadRecents = useCallback(() => {
    api
      .recents()
      .then((r) => setRecents(r.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    api
      .me()
      .then((p) => {
        setProfile(p);
        loadRecents();
      })
      .catch(() => setProfile(null))
      .finally(() => setChecking(false));
  }, [loadRecents]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const updateBot = (fn: (m: BotMsg) => BotMsg) =>
    setMessages((ms) => {
      const copy = [...ms];
      const i = copy.length - 1;
      if (i >= 0 && copy[i].role === "assistant") copy[i] = fn(copy[i] as BotMsg);
      return copy;
    });

  const send = async (text: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    setInChat(true);
    setMessages((ms) => [
      ...ms,
      { role: "user", text },
      { role: "assistant", text: "", cards: [], status: [], suggestions: [], done: false, ts: Date.now() },
    ]);
    try {
      await chat(convId, text, (e) => {
        if (e.type === "meta") {
          setConvId(e.conversation_id);
          setTitle(e.title);
        } else if (e.type === "status") updateBot((m) => ({ ...m, status: [...m.status, e.label] }));
        else if (e.type === "card") updateBot((m) => ({ ...m, cards: [...m.cards, e.card] }));
        else if (e.type === "text") updateBot((m) => ({ ...m, text: m.text + e.delta }));
        else if (e.type === "text_reset") updateBot((m) => ({ ...m, text: e.text }));
        else if (e.type === "suggestions") updateBot((m) => ({ ...m, suggestions: e.items }));
        else if (e.type === "error") updateBot((m) => ({ ...m, error: e.message }));
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setProfile(null);
        return;
      }
      updateBot((m) => ({ ...m, error: err instanceof Error ? err.message : "Le serveur ne répond pas." }));
    } finally {
      updateBot((m) => {
        setLive(m.error || m.text);
        return { ...m, done: true };
      });
      busyRef.current = false;
      setBusy(false);
      loadRecents();
    }
  };

  const shortcut = (s: Shortcut) => {
    if (s.message.endsWith(" ")) {
      setInChat(true);
      requestAnimationFrame(() => composer.current?.fill(s.message));
    } else send(s.message);
  };

  const newConversation = () => {
    if (busyRef.current) return;
    setConvId(null);
    setMessages([]);
    setTitle("Nouvelle conversation");
    setNotice(null);
  };

  const openRecent = async (id: string) => {
    if (busyRef.current) return;
    try {
      const c = await api.conversation(id);
      const ms = (c.messages as Msg[]).map((m) => (m.role === "assistant" ? { ...m, done: true, ts: (m.ts || 0) * 1000 } : m));
      setConvId(id);
      setMessages(ms);
      setTitle(recents.find((r) => r.id === id)?.title || "Conversation");
      setNotice(null);
      setInChat(true);
    } catch (err) {
      setConvId(null);
      setMessages([]);
      setNotice(err instanceof Error ? err.message : "Conversation indisponible.");
      setInChat(true);
    }
  };

  const logout = async () => {
    await api.logout().catch(() => undefined);
    setProfile(null);
    setStarted(false);
    setInChat(false);
    newConversation();
  };

  if (checking) {
    return (
      <div className="flex h-full items-center justify-center">
        <Orb size={56} thinking label="Chargement" />
      </div>
    );
  }

  if (!profile) {
    if (mobile && !started) return <Welcome onStart={() => setStarted(true)} theme={theme} onTheme={toggleTheme} />;
    return (
      <Login
        theme={theme}
        onTheme={toggleTheme}
        onLogged={(p) => {
          setProfile(p);
          loadRecents();
        }}
      />
    );
  }

  const variant = mobile ? "mobile" : "desktop";
  const box = (
    <Composer
      ref={composer}
      onSend={send}
      busy={busy}
      variant={variant}
      placeholder={mobile ? "Message" : profile.user.role === "admin" ? "« Où en est l'installation ? »…" : "Demandez à votre boutique…"}
    />
  );

  if (mobile && !inChat) {
    return (
      <MobileHome
        profile={profile}
        recents={recents}
        onShortcut={shortcut}
        onAsk={send}
        onOpen={openRecent}
        onLogout={logout}
        theme={theme}
        onTheme={toggleTheme}
        composer={box}
      />
    );
  }

  const lastBot = messages.length - 1;
  const thread = (
    <div className="flex flex-col gap-[18px]">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <UserMessage key={i} text={m.text} variant={variant} />
        ) : (
          <AssistantMessage
            key={i}
            msg={m}
            busy={busy}
            variant={variant}
            ctx={{
              live: i === lastBot && m.done && !busy,
              onSend: send,
              onEdit: (t) => composer.current?.fill(t),
              followUp: (() => {
                const next = messages[i + 1];
                if (!next || next.role !== "user") return null;
                if (next.text === "Oui, je confirme.") return "confirmed";
                if (next.text === "Non, annule.") return "cancelled";
                return null;
              })(),
            }}
          />
        ),
      )}
    </div>
  );

  const empty = (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center">
      <Orb size={72} />
      <div>
        <h1 className="text-[24px] font-semibold">Bonjour, {profile.user.name}</h1>
        <p className="mt-1 text-[15px] text-muted">Comment puis-je vous aider ?</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        {profile.shortcuts.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => shortcut(s)}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel px-3.5 text-[14px] shadow-soft"
          >
            <ShortcutIcon name={s.icon} size={18} className={ACCENT[s.accent]?.ink} />
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full" data-busy={busy ? "true" : "false"}>
      {!mobile && !collapsed && (
        <Sidebar
          profile={profile}
          recents={recents}
          activeId={convId}
          onNew={newConversation}
          onShortcut={shortcut}
          onOpen={openRecent}
          onCollapse={() => setCollapsed(true)}
          onLogout={logout}
          theme={theme}
          onTheme={toggleTheme}
        />
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        {mobile ? (
          <header className="flex items-center justify-between px-4 pb-2 pt-3">
            <button
              type="button"
              onClick={() => setInChat(false)}
              aria-label="Retour à l'accueil"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-panel shadow-soft"
            >
              <CaretLeft size={20} />
            </button>
            <h1 className="mx-2 truncate text-[17px] font-semibold">{title}</h1>
            <ThemeButton theme={theme} onToggle={toggleTheme} className="bg-panel shadow-soft" />
          </header>
        ) : (
          collapsed && (
            <div className="px-3 pt-3">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Ouvrir le menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-bubble"
              >
                <SidebarSimple size={18} />
              </button>
            </div>
          )
        )}
        <div ref={scroller} className="flex flex-1 flex-col overflow-y-auto">
          <div className={`mx-auto flex w-full max-w-[720px] flex-1 flex-col ${mobile ? "px-4 pt-2" : "px-6 pt-9"} pb-4`}>
            {notice && (
              <p role="status" className="mb-4 rounded-xl border border-line bg-panel px-4 py-3 text-[14px] text-ink-2">
                {notice}
              </p>
            )}
            {messages.length === 0 ? empty : thread}
          </div>
        </div>
        <footer className={`mx-auto flex w-full max-w-[720px] flex-col items-center gap-2 ${mobile ? "px-4 pb-4" : "px-6 pb-3.5"} pt-3`}>
          {box}
          {!mobile && <div className="text-center text-[12px] text-muted">{DISCLAIMER}</div>}
        </footer>
        <div className="sr-only" aria-live="polite">
          {live}
        </div>
      </main>
    </div>
  );
}
