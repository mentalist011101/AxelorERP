import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, List, ShieldCheck, SidebarSimple } from "@phosphor-icons/react";
import { api, ApiError, chat } from "./api";
import { Composer, type ComposerHandle, type ContextKey } from "./components/Composer";
import { ContextPanel } from "./components/ContextPanel";
import { AssistantMessage, UserMessage } from "./components/Message";
import { Orb } from "./components/Orb";
import { PERIODES, Reporting } from "./components/Reporting";
import { Empty, Login, MobileHome, Sidebar, Welcome } from "./components/Screens";
import { SettingsDialog } from "./components/SettingsDialog";
import { useSettings } from "./settings";
import type { Action, BotMsg, Home, Msg, Periode, Profile, Recent, Ref, Space } from "./types";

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
  const [atBottom, setAtBottom] = useState(true);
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
  const [view, setView] = useState<"chat" | "reporting">("chat");
  const [periode, setPeriode] = useState<Periode>("jour");
  const busyRef = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const composer = useRef<ComposerHandle>(null);
  const scroller = useRef<HTMLDivElement>(null);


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

  /** opts.fresh : nouvelle conversation (question posée depuis les Reportings) ; opts.context : période ou emplacement */
  const send = async (text: string, opts?: { fresh?: boolean; context?: string }) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    setDrawer(false);
    setView("chat");
    if (opts?.fresh) {
      setConvId(null);
      setTitle("Nouvelle conversation");
      setPanel(null);
    }
    setMessages((ms) => [
      ...(opts?.fresh ? [] : ms),
      { role: "user", text },
      { role: "assistant", text: "", cards: [], status: [], steps: [], suggestions: [], done: false, ts: Date.now() },
    ]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      await chat(
        opts?.fresh ? null : convId,
        text,
        opts?.context || context,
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

  const clearRecents = async () => {
    if (busyRef.current) return;
    if (!window.confirm("Effacer tout l'historique de vos conversations ? Cette action ne peut pas être annulée.")) return;
    try {
      await api.clearRecents();
      setRecents([]);
      newConversation();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Historique non effacé.");
    }
  };

  const newConversation = useCallback(() => {
    if (busyRef.current) return;
    setView("chat");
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
    setDrawer(false);
    try {
      const c = await api.conversation(id);
      const ms = (c.messages as Msg[]).map((m) =>
        m.role === "assistant"
          ? { ...m, steps: m.steps || [], suggestions: (m.suggestions || []).filter((s) => typeof s === "object"), done: true, ts: (m.ts || 0) * 1000 }
          : m,
      );
      setConvId(id);
      setView("chat");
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

  const openReporting = () => {
    setDrawer(false);
    setPanel(null);
    setView("reporting");
  };
  const reporting = view === "reporting";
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
      onNew={newConversation}
      onSpace={space}
      onOpen={openRecent}
      onClear={clearRecents}
      onLogout={logout}
      theme={settings.theme}
      onTheme={(t) => updateSettings({ theme: t })}
      busyId={busy ? convId : null}
      reportingActive={view === "reporting"}
      onReporting={profile.reporting ? openReporting : undefined}
      onSettings={() => {
        setDrawer(false);
        setSettingsOpen(true);
      }}
      onClose={mobile ? () => setDrawer(false) : undefined}
    />
  );
  const iconBtn = "flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-ink-3 hover:bg-raised hover:text-ink-2";
  const roundBtn = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2";
  const panelTarget = panel || cited;
  const axelorLabel = slow ? "Axelor connecté · réponses lentes" : "Axelor connecté · données en direct";
  const mobileHome = mobile && messages.length === 0 && !reporting;
  const deskHome = !mobile && messages.length === 0; // ordinateur : saisie au centre de l'accueil, suggestions dessous
  const composerEl = (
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
  );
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
      <SidebarSimple size={mobile ? 20 : 15} mirrored />
    </button>
  );

  return (
    <div className={`flex h-full ${mobile ? "bg-app" : ""} ${mobileHome ? "dots" : ""}`} data-busy={busy ? "true" : "false"}>
      {!mobile && sidebar}
      {mobile && drawer && (
        <div className="fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-scrim" onClick={() => setDrawer(false)} aria-hidden />
          <div className="relative h-full">{sidebar}</div>
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        {mobile ? (
          // téléphone : menu, logo (retour à l'accueil), état d'Axelor — même en-tête sur l'accueil et en conversation
          <header className="flex h-14 shrink-0 items-center gap-1 px-2">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu" className={roundBtn}>
              <List size={21} aria-hidden />
            </button>
            <button type="button" onClick={newConversation} aria-label="Retour à l'accueil" className="grad-text px-1 font-display text-[17px] font-bold tracking-[0.14em]">
              DLEC
            </button>
            <span className="min-w-0 flex-1 truncate px-1 text-[13px] text-muted">{reporting ? "Reportings" : messages.length ? title : ""}</span>
            {panelToggle}
            <span className={roundBtn} role="img" aria-label={axelorLabel} title={axelorLabel}>
              <ShieldCheck size={20} weight="duotone" className={slow ? "text-warn" : "text-ok"} aria-hidden />
            </span>
          </header>
        ) : (
          <header className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-5">
            <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center gap-2.5">
              <span className="shrink-0 text-muted">{reporting ? "Reportings" : messages.length ? area : "Assistant"}</span>
              <span className="text-sep" aria-hidden>
                /
              </span>
              <span className="truncate font-medium">{reporting ? PERIODES.find((p) => p.key === periode)?.label : title}</span>
            </nav>
            <div className="ml-auto flex items-center gap-1">
              {panelToggle}
              <span className="flex h-8 w-8 items-center justify-center" role="img" aria-label={axelorLabel} title={axelorLabel}>
                <ShieldCheck size={19} weight="duotone" className={slow ? "text-warn" : "text-ok"} aria-hidden />
              </span>
            </div>
          </header>
        )}
        {reporting ? (
          <Reporting periode={periode} onPeriode={setPeriode} mobile={mobile}
            onAsk={(t) => send(t, { fresh: true, context: `periode-${periode}` })} />
        ) : (
        <>
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
          }}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className={`mx-auto flex w-full max-w-[672px] flex-1 flex-col ${mobile ? (mobileHome ? "px-5 pb-1 pt-2" : "px-4 pb-4 pt-2") : "px-4 pb-4 pt-8"}`}>
            {notice && (
              <p role="status" className="mb-4 text-[13px] text-ink-3">
                {notice}
              </p>
            )}
            {messages.length === 0 ? (
              mobile ? (
                <MobileHome profile={profile} home={home} onAction={act} onReporting={profile.reporting ? openReporting : undefined} />
              ) : (
                <Empty profile={profile} home={home} onAction={act}>
                  {composerEl}
                </Empty>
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
                      showSuggestions={settings.suggestions}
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
        {!atBottom && messages.length > 0 && (
          <div className="relative mx-auto w-full max-w-[672px]">
            <button
              type="button"
              aria-label="Aller en bas"
              onClick={() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })}
              className="pop absolute -top-12 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-line-2 bg-side text-ink-2 shadow-float"
            >
              <ArrowDown size={16} aria-hidden />
            </button>
          </div>
        )}
        <footer className={`mx-auto flex w-full max-w-[672px] shrink-0 flex-col items-center gap-2 px-4 pt-2 ${mobile ? "pb-[max(14px,env(safe-area-inset-bottom))]" : "pb-4"}`}>
          {!deskHome && composerEl}
          {!mobileHome && <div className="text-center text-[11.5px] text-muted">{DISCLAIMER}</div>}
        </footer>
        </>
        )}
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
