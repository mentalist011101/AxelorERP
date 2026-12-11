import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, List, SidebarSimple } from "@phosphor-icons/react";
import { api, ApiError, chat } from "./api";
import { Composer, type ComposerHandle, type ContextKey } from "./components/Composer";
import { ContextPanel } from "./components/ContextPanel";
import { AssistantMessage, UserMessage } from "./components/Message";
import { Orb } from "./components/Orb";
import { Empty, Login, MobileHome, Sidebar, Welcome } from "./components/Screens";
import { SettingsDialog } from "./components/SettingsDialog";
import { resolvedTheme, speak, useSettings } from "./settings";
import type { Action, BotMsg, Home, Msg, Profile, Recent, Ref, Space } from "./types";

const DISCLAIMER = "Les chiffres viennent d'Axelor. Vérifiez avant une décision importante.";
const SLOW_MS = 3000; // un outil Axelor plus lent que cela : le point de connexion passe à l'orange

function useMedia(q: string) {
  const [on, setOn] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [q]);
  return on;
}

/** Rubrique du fil d'Ariane, d'après le premier outil appelé dans la conversation. */
const AREA: [RegExp, string][] = [
  [/stock|rupture|mouvement|article/, "Stock"],
  [/facture|paiement|impaye/, "Factures"],
  [/vente|devis|commande|livraison|marge|client/, "Ventes"],
  [/installation|societe|etape|inventaire/, "Installation"],
];

/** Dernier objet cité (article ou commande) : c'est lui que le panneau de contexte montre. */
function lastRef(messages: Msg[]): NonNullable<Ref> | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role !== "assistant") continue;
    for (let j = m.cards.length - 1; j >= 0; j--) {
      const c = m.cards[j];
      if ((c.type === "stock" || c.type === "suivi") && c.ref) return c.ref;
    }
  }
  return null;
}

export default function App() {
  const mobile = useMedia("(max-width: 767px)");
  const wide = useMedia("(min-width: 1200px)");
  const [settings, updateSettings] = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const spoken = useRef(0); // dernière réponse lue automatiquement (évite une double lecture)
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);
  const [started, setStarted] = useState(false); // téléphone : « Commencer » cliqué
  const [drawer, setDrawer] = useState(false);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [home, setHome] = useState<Home | null>(null);
  const [convId, setConvId] = useState<string | null>(null);
  const [title, setTitle] = useState("Nouvelle conversation");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [context, setContext] = useState<ContextKey>("societe");
  const [panel, setPanel] = useState<NonNullable<Ref> | null>(null);
  const [panelClosed, setPanelClosed] = useState(false); // fermé à la main : plus d'ouverture automatique
  const busyRef = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const composer = useRef<ComposerHandle>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const theme = resolvedTheme(settings.theme);
  const toggleTheme = () => updateSettings({ theme: theme === "dark" ? "clair" : "sombre" });

  const loadRecents = useCallback(() => {
    api.recents().then((r) => setRecents(r.items)).catch(() => undefined);
  }, []);
  const loadHome = useCallback(() => {
    api.home().then(setHome).catch(() => setHome(null));
  }, []);

  const welcome = useCallback(
    (p: Profile) => {
      setProfile(p);
      const pref = settingsRef.current.context;
      setContext(pref !== "auto" ? pref : p.user.role === "vendeur" ? "boutique" : "societe");
      loadRecents();
      loadHome();
    },
    [loadRecents, loadHome],
  );

  useEffect(() => {
    api.me().then(welcome).catch(() => setProfile(null)).finally(() => setChecking(false));
  }, [welcome]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // le panneau s'ouvre de lui-même sur grand écran quand la conversation porte sur un objet
  const cited = useMemo(() => lastRef(messages), [messages]);
  useEffect(() => {
    if (cited && wide && !mobile && !panelClosed && settings.autoPanel) setPanel(cited);
  }, [cited, wide, mobile, panelClosed, settings.autoPanel]);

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
    setDrawer(false);
    setMessages((ms) => [
      ...ms,
      { role: "user", text },
      { role: "assistant", text: "", cards: [], status: [], steps: [], suggestions: [], done: false, ts: Date.now() },
    ]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      await chat(
        convId,
        text,
        context,
        (e) => {
          if (e.type === "meta") {
            setConvId(e.conversation_id);
            setTitle(e.title);
          } else if (e.type === "status") updateBot((m) => ({ ...m, status: [...m.status, e.label], pending: e.label }));
          else if (e.type === "step") {
            updateBot((m) => ({ ...m, steps: [...m.steps, e], pending: null }));
            setSlow(e.ms > SLOW_MS);
          }
          else if (e.type === "card") updateBot((m) => ({ ...m, cards: [...m.cards, e.card] }));
          else if (e.type === "text") updateBot((m) => ({ ...m, text: m.text + e.delta }));
          else if (e.type === "text_reset") updateBot((m) => ({ ...m, text: e.text }));
          else if (e.type === "note") updateBot((m) => ({ ...m, note: e.text }));
          else if (e.type === "suggestions") updateBot((m) => ({ ...m, suggestions: e.items }));
          else if (e.type === "error") {
            updateBot((m) => ({ ...m, error: e.message }));
            if (e.relogin) setTimeout(() => setProfile(null), 2500);
          }
        },
        ctrl.signal,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        updateBot((m) => ({ ...m, note: m.note || "Réponse arrêtée." }));
      } else if (err instanceof ApiError && err.status === 401) {
        setProfile(null);
        return;
      } else updateBot((m) => ({ ...m, error: err instanceof Error ? err.message : "Le serveur ne répond pas." }));
    } finally {
      setMessages((ms) => {
        const i = ms.length - 1;
        const m = ms[i];
        if (!m || m.role !== "assistant") return ms;
        setLive(m.error || m.text);
        // lecture automatique (réglage Voix) : seulement une réponse complète, jamais une erreur
        const s = settingsRef.current;
        if (s.autoRead && m.text && !m.error && spoken.current !== m.ts && (spoken.current = m.ts) && speak(m.text.replace(/\*\*/g, ""), s, () => setSpeakingIdx(null))) setSpeakingIdx(i);
        const copy = [...ms];
        copy[i] = { ...m, done: true };
        return copy;
      });
      abort.current = null;
      busyRef.current = false;
      setBusy(false);
      loadRecents();
    }
  };

  const act = (a: Action) => (a.prefill ? composer.current?.fill(a.message) : send(a.message));
  const space = (s: Space) => {
    setDrawer(false);
    send(s.message);
  };

  const stopSpeech = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingIdx(null);
  };

  const newConversation = useCallback(() => {
    if (busyRef.current) return;
    stopSpeech();
    setConvId(null);
    setMessages([]);
    setTitle("Nouvelle conversation");
    setNotice(null);
    setPanel(null);
    setPanelClosed(false);
    setDrawer(false);
    loadHome();
  }, [loadHome]);

  const openRecent = async (id: string) => {
    if (busyRef.current) return;
    stopSpeech();
    setDrawer(false);
    try {
      const c = await api.conversation(id);
      const ms = (c.messages as Msg[]).map((m) =>
        m.role === "assistant"
          ? { ...m, steps: m.steps || [], suggestions: (m.suggestions || []).filter((s) => typeof s === "object"), done: true, ts: (m.ts || 0) * 1000 }
          : m,
      );
      setConvId(id);
      setMessages(ms);
      setTitle(recents.find((r) => r.id === id)?.title || "Conversation");
      setNotice(null);
      setPanel(null);
      setPanelClosed(false);
    } catch (err) {
      setConvId(null);
      setMessages([]);
      setNotice(err instanceof Error ? err.message : "Conversation indisponible.");
    }
  };

  const logout = async () => {
    await api.logout().catch(() => undefined);
    setProfile(null);
    setStarted(false);
    setSettingsOpen(false);
    newConversation();
  };

  if (checking) {
    return (
      <div className="flex h-full items-center justify-center">
        <Orb size={40} thinking label="Chargement" />
      </div>
    );
  }

  if (!profile) {
    if (mobile && !started) return <Welcome onStart={() => setStarted(true)} />;
    return <Login onLogged={welcome} />;
  }

  const lastBot = messages.length - 1;
  const ctx = {
    live: !busy,
    onSend: send,
    onEdit: (t: string) => composer.current?.fill(t),
    onOpen: (r: NonNullable<Ref>) => {
      setPanel(r);
      setPanelClosed(false);
    },
  };
  const area = (() => {
    for (const m of messages) if (m.role === "assistant" && m.steps[0]?.tool) {
      const hit = AREA.find(([re]) => re.test(m.steps[0].tool || ""));
      if (hit) return hit[1];
    }
    return "Conversations";
  })();

  const sidebar = (
    <Sidebar
      profile={profile}
      recents={recents}
      activeId={convId}
      counters={home?.counters || {}}
      slow={slow}
      onNew={newConversation}
      onSpace={space}
      onOpen={openRecent}
      onLogout={logout}
      theme={theme}
      onTheme={toggleTheme}
      onSettings={() => {
        setDrawer(false);
        setSettingsOpen(true);
      }}
      onClose={mobile ? () => setDrawer(false) : undefined}
    />
  );
  const iconBtn = "flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-ink-3 hover:bg-raised hover:text-ink-2";
  const roundBtn = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-ink shadow-card";
  const panelTarget = panel || cited;
  const mobileHome = mobile && messages.length === 0;
  const panelToggle = panelTarget && (
    <button
      type="button"
      onClick={() => {
        if (panel) {
          setPanel(null);
          setPanelClosed(true);
        } else {
          setPanel(panelTarget);
          setPanelClosed(false);
        }
      }}
      aria-label={panel ? "Masquer le panneau de contexte" : "Afficher le panneau de contexte"}
      aria-pressed={Boolean(panel)}
      className={mobile ? roundBtn : iconBtn}
    >
      <SidebarSimple size={mobile ? 18 : 15} mirrored />
    </button>
  );

  return (
    <div className={`flex h-full ${mobile ? "bg-app" : ""}`} data-busy={busy ? "true" : "false"}>
      {!mobile && sidebar}
      {mobile && drawer && (
        <div className="fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-scrim" onClick={() => setDrawer(false)} aria-hidden />
          <div className="relative h-full">{sidebar}</div>
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        {mobile ? (
          !mobileHome && (
            // téléphone (maquette MobileChat) : retour rond, titre centré
            <header className="grid h-[68px] shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 px-4 pt-2">
              <button type="button" onClick={newConversation} aria-label="Retour à l'accueil" className={roundBtn}>
                <ArrowLeft size={18} weight="bold" aria-hidden />
              </button>
              <h1 className="truncate text-center text-[17px] font-semibold">{title}</h1>
              {panelToggle || (
                <button type="button" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu" className={roundBtn}>
                  <List size={18} aria-hidden />
                </button>
              )}
            </header>
          )
        ) : (
          <header className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-5">
            <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center gap-2.5">
              <span className="shrink-0 text-muted">{messages.length ? area : "Assistant"}</span>
              <span className="text-sep" aria-hidden>
                /
              </span>
              <span className="truncate font-medium">{title}</span>
            </nav>
            <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-line-btn px-2.5 py-[3px] text-[12px] text-ink-3 sm:flex">
              <span className={`h-1.5 w-1.5 rounded-full ${slow ? "bg-warn-bar" : "bg-ok"}`} aria-hidden />
              Axelor · données en direct
            </span>
            <div className="flex items-center gap-1">{panelToggle}</div>
          </header>
        )}
        <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className={`mx-auto flex w-full max-w-[672px] flex-1 flex-col ${mobile ? (mobileHome ? "px-[18px] pb-4 pt-12" : "px-4 pb-4 pt-2") : "px-4 pb-4 pt-8"}`}>
            {notice && (
              <p role="status" className="mb-4 text-[13px] text-ink-3">
                {notice}
              </p>
            )}
            {messages.length === 0 ? (
              mobile ? (
                <MobileHome
                  profile={profile}
                  home={home}
                  recents={recents}
                  onAction={act}
                  onOpen={openRecent}
                  onAll={() => setDrawer(true)}
                  onSettings={() => setSettingsOpen(true)}
                />
              ) : (
                <Empty profile={profile} home={home} onAction={act} />
              )
            ) : (
              <div className="flex flex-col gap-3.5">
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={i} className={`flex flex-col ${i > 0 ? "mt-5" : ""}`}>
                      <UserMessage text={m.text} mobile={mobile} />
                    </div>
                  ) : (
                    <AssistantMessage
                      key={i}
                      msg={m}
                      running={busy && i === lastBot && !m.done}
                      mobile={mobile}
                      latest={i === lastBot}
                      voice={settings}
                      showSuggestions={settings.suggestions}
                      speaking={speakingIdx === i}
                      onSpeak={(on) => setSpeakingIdx(on ? i : null)}
                      ctx={{
                        ...ctx,
                        live: i === lastBot && m.done && !busy,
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
            )}
          </div>
        </div>
        <footer className={`mx-auto flex w-full max-w-[672px] shrink-0 flex-col items-center gap-2 px-4 pt-2 ${mobile ? "pb-[max(14px,env(safe-area-inset-bottom))]" : "pb-4"}`}>
          <Composer
            ref={composer}
            onSend={send}
            onStop={() => abort.current?.abort()}
            busy={busy}
            commands={profile.commands}
            context={context}
            onContext={setContext}
            mobile={mobile}
            enterSends={settings.enterSends}
          />
          {!mobileHome && <div className="text-center text-[11.5px] text-muted">{DISCLAIMER}</div>}
        </footer>
        <div className="sr-only" aria-live="polite">
          {live}
        </div>
      </main>
      {panel && (
        <ContextPanel
          key={`${panel.kind}-${panel.code}`}
          target={panel}
          axelorUrl={profile.axelor_url}
          live={!busy}
          onAct={(a) => {
            if (mobile) setPanel(null);
            act(a);
          }}
          onClose={() => {
            setPanel(null);
            setPanelClosed(true);
          }}
          sheet={mobile || !wide}
          refresh={messages.filter((m) => m.role === "assistant" && m.done).length}
        />
      )}
      {settingsOpen && (
        <SettingsDialog
          profile={profile}
          settings={settings}
          onChange={updateSettings}
          onLogout={logout}
          onClose={() => setSettingsOpen(false)}
          mobile={mobile}
        />
      )}
    </div>
  );
}
