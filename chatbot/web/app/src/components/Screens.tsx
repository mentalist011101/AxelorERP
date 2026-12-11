import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CaretRight, ChartLineUp, Desktop, GearSix, MagnifyingGlass, Moon, NotePencil, SignOut, Sun, Trash, Warning, X } from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { Action, Home, Profile, Recent, Space } from "../types";
import type { ThemePref } from "../settings";
import { NamedIcon } from "./Icon";
import { Orb } from "./Orb";

const initial = (name: string) => (name.trim()[0] || "?").toUpperCase();
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";

// ------------------------------------------------------------------ accueil avant connexion (téléphone)
export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <main className="flex min-h-full justify-center bg-app">
      <div className="flex w-full max-w-[420px] flex-col items-center gap-9 px-7 pb-10 pt-[11vh]">
        <h1 className="text-center text-[34px] font-semibold leading-[1.18] tracking-[-0.02em]">
          Votre <span className="grad-text">assistant</span> pour gérer la boutique
        </h1>
        <div className="relative flex h-[260px] w-[240px] items-center justify-center">
          <div className="pop absolute -left-1.5 top-1.5 z-10 rounded-[16px_16px_16px_4px] bg-card px-4 py-2.5 text-[15px] font-medium shadow-float">
            Bonjour !
          </div>
          <div className="orb-glow rounded-full">
            <Orb size={200} />
          </div>
        </div>
        <p className="mt-auto text-center text-[15px] leading-[1.55] text-ink-3">
          Stock, ventes, factures et encaissements : posez votre question comme à un collègue.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="flex h-[58px] w-full items-center justify-center gap-2.5 rounded-full bg-card text-[16px] font-semibold text-ink shadow-float"
        >
          Commencer
          <ArrowRight size={18} weight="bold" aria-hidden />
        </button>
      </div>
    </main>
  );
}

// ------------------------------------------------------------------ connexion (+ code de vérification 2FA)
const FIELD =
  "h-10 rounded-[8px] border border-line-2 bg-field px-3 text-[14px] text-ink shadow-soft outline-none transition-shadow duration-150 ease-out focus:shadow-focus focus-visible:outline-none";

export function Login({ onLogged }: { onLogged: (p: Profile) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (step === "password") {
        const r = await api.login(username, password);
        setPassword("");
        if ("step" in r) {
          setStep("code");
          setCode("");
        } else onLogged(r);
      } else {
        onLogged(await api.loginCode(code));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Le serveur ne répond pas.");
      if (step === "password") setPassword("");
      else {
        setCode("");
        if (err instanceof ApiError && err.restart) setStep("password");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="flex min-h-full items-center justify-center px-6 py-10">
      <form className="flex w-full max-w-[340px] flex-col gap-3.5" onSubmit={submit}>
        <div className="mb-3 flex flex-col items-center gap-3">
          <Orb size={40} />
          <h1 className="text-center text-[18px] font-medium tracking-[-0.01em]">
            {step === "password" ? "Assistant DLEC" : "Code de vérification"}
          </h1>
          <p className="text-center text-[13px] leading-[1.6] text-ink-3">
            {step === "password"
              ? "Connectez-vous avec votre compte Axelor."
              : recovery
                ? "Saisissez un de vos codes de secours. Chaque code ne sert qu'une fois."
                : "Ouvrez votre application d'authentification et saisissez le code à 6 chiffres."}
          </p>
        </div>
        {step === "password" ? (
          <>
            <label className="flex flex-col gap-1.5 text-[12.5px] text-ink-3">
              Identifiant
              <input name="username" autoComplete="username" autoCapitalize="none" required value={username}
                onChange={(e) => setUsername(e.target.value)} className={FIELD} />
            </label>
            <label className="flex flex-col gap-1.5 text-[12.5px] text-ink-3">
              Mot de passe
              <input name="password" type="password" autoComplete="current-password" required value={password}
                onChange={(e) => setPassword(e.target.value)} className={FIELD} />
            </label>
          </>
        ) : (
          <label className="flex flex-col gap-1.5 text-[12.5px] text-ink-3">
            {recovery ? "Code de secours" : "Code à 6 chiffres"}
            <input
              key={recovery ? "recovery" : "totp"}
              name="code"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              autoFocus
              required
              inputMode={recovery ? "text" : "numeric"}
              pattern={recovery ? undefined : "[0-9 ]{6,7}"}
              maxLength={recovery ? 32 : 7}
              placeholder={recovery ? "XXXX-XXXX" : "123 456"}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${FIELD} num font-mono tracking-[0.2em] placeholder:text-faint`}
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-err">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="mt-1 h-10 rounded-[8px] bg-btn text-[13.5px] font-medium text-btn-ink disabled:opacity-60">
          {step === "password" ? (pending ? "Connexion…" : "Se connecter") : pending ? "Vérification…" : "Vérifier"}
        </button>
        {step === "code" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <button type="button" onClick={() => { setRecovery((r) => !r); setCode(""); setError(null); }}
              className="h-8 rounded-[6px] px-1 text-ink-2 underline-offset-4 hover:underline">
              {recovery ? "Utiliser l'application" : "Utiliser un code de secours"}
            </button>
            <button type="button" onClick={() => { setStep("password"); setRecovery(false); setError(null); }}
              className="h-8 rounded-[6px] px-1 text-ink-3 underline-offset-4 hover:underline">
              Retour
            </button>
          </div>
        )}
      </form>
    </main>
  );
}

// ------------------------------------------------------------------ compte (pied de la barre) : la ligne entière ouvre le menu
function AccountMenu({ profile, theme, onTheme, onLogout, onSettings }: {
  profile: Profile;
  theme: ThemePref;
  onTheme: (t: ThemePref) => void;
  onLogout: () => void;
  onSettings: () => void;
}) {
  const [open, setOpen] = useState(false);
  const item = "flex h-10 w-full items-center gap-3 rounded-[8px] px-2.5 text-left text-[14px] text-ink-2 hover:bg-raised";
  const themes: { key: ThemePref; label: string; Icon: typeof Sun }[] = [
    { key: "systeme", label: "Automatique", Icon: Desktop },
    { key: "clair", label: "Clair", Icon: Sun },
    { key: "sombre", label: "Sombre", Icon: Moon },
  ];
  const sub = [profile.user.role_label, profile.user.company].filter(Boolean).join(" · ");
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Menu du compte"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2.5 rounded-[10px] px-1.5 py-1.5 text-left hover:bg-raised"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-semibold text-white" aria-hidden>
          {initials(profile.user.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold text-ink">{profile.user.name}</span>
          <span className="block truncate text-[12px] text-muted">{sub}</span>
        </span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div role="menu" className="rise absolute bottom-full left-0 right-0 z-20 mb-2 rounded-[12px] border border-line-2 bg-raised p-1.5 shadow-float">
            <div className="truncate px-2.5 pb-1.5 pt-1 text-[12px] text-muted">{profile.user.login}</div>
            <button type="button" role="menuitem" className={item} onClick={() => { onSettings(); setOpen(false); }}>
              <GearSix size={18} className="text-ink-3" />
              Paramètres
            </button>
            <div className="flex h-10 items-center gap-3 px-2.5 text-[14px] text-ink-2">
              <Sun size={18} className="text-ink-3" aria-hidden />
              <span className="flex-1">Thème</span>
              <div role="radiogroup" aria-label="Thème" className="flex gap-0.5 rounded-[8px] bg-seg p-0.5">
                {themes.map(({ key, label, Icon }) => (
                  <button key={key} type="button" role="radio" aria-checked={theme === key} aria-label={label} title={label}
                    onClick={() => onTheme(key)}
                    className={`flex h-7 w-8 items-center justify-center rounded-[6px] ${theme === key ? "bg-seg-on text-ink" : "text-ink-3 hover:text-ink-2"}`}>
                    <Icon size={15} aria-hidden />
                  </button>
                ))}
              </div>
            </div>
            <div className="mx-2 my-1 border-t border-line" />
            <button type="button" role="menuitem" className={item} onClick={onLogout}>
              <SignOut size={18} className="text-ink-3" />
              Se déconnecter
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ barre latérale (248 px ; tiroir sur téléphone)
export function Sidebar({
  profile,
  recents,
  activeId,
  counters,
  busyId,
  onNew,
  onSpace,
  onOpen,
  onClear,
  onLogout,
  theme,
  onTheme,
  onSettings,
  onClose,
  reportingActive = false,
  onReporting,
}: {
  profile: Profile;
  recents: Recent[];
  activeId: string | null;
  counters: Record<string, number>;
  /** conversation dont une réponse est en cours (point vert) */
  busyId: string | null;
  onNew: () => void;
  onSpace: (s: Space) => void;
  onOpen: (id: string) => void;
  onClear: () => void;
  onLogout: () => void;
  theme: ThemePref;
  onTheme: (t: ThemePref) => void;
  onSettings: () => void;
  onClose?: () => void;
  /** écran Reportings affiché (ligne active) ; onReporting absent : rôle sans reportings */
  reportingActive?: boolean;
  onReporting?: () => void;
}) {
  const [search, setSearch] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const shown = recents.filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()));
  const drawer = Boolean(onClose);
  // shrink-0 : dans une colonne flexible, les lignes se seraient écrasées dès que la fenêtre est basse
  const row = `flex w-full shrink-0 items-center gap-3 rounded-[8px] px-2.5 text-left text-ink-2 hover:bg-raised hover:text-ink ${drawer ? "h-11 text-[15px]" : "h-8 text-[13.5px]"}`;
  const section = "flex shrink-0 items-center justify-between px-2.5 pb-1 pt-5 text-[11px] font-medium uppercase tracking-[0.08em] text-faint";

  // raccourcis clavier : N (nouvelle conversation, hors saisie) et ⌘K / Ctrl+K (rechercher)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName || "");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => (s === null ? "" : s));
        requestAnimationFrame(() => input.current?.focus());
      } else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        onNew();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onNew]);

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-line bg-side px-2 py-3 ${drawer ? "slide-in w-[min(86vw,320px)]" : "w-[248px]"}`}
      aria-label="Menu"
    >
      <div className="mb-1 flex h-10 shrink-0 items-center gap-2.5 px-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-chip text-[11.5px] font-semibold text-ink-2" aria-hidden>
          {initial(profile.user.company || "D")}
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{profile.user.company || "DLEC"}</span>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-3 hover:bg-raised">
            <X size={18} />
          </button>
        )}
      </div>
      {/* ordinateur : « Nouvelle conversation » en haut, comme ChatGPT ; téléphone : gros bouton en bas du tiroir */}
      {!drawer && (
        <button type="button" onClick={onNew} className={row}>
          <NotePencil size={16} className="text-ink-3" aria-hidden />
          Nouvelle conversation
          <span className="ml-auto font-mono text-[11px] text-faint">N</span>
        </button>
      )}
      <button type="button" onClick={() => setSearch(search === null ? "" : null)} aria-expanded={search !== null} className={row}>
        <MagnifyingGlass size={drawer ? 19 : 16} className="text-ink-3" aria-hidden />
        Rechercher
        {!drawer && <span className="ml-auto font-mono text-[11px] text-faint">⌘K</span>}
      </button>
      {search !== null && (
        <input
          ref={input}
          autoFocus
          aria-label="Rechercher dans les conversations"
          placeholder="Titre de la conversation…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setSearch(null)}
          className="mx-1 mt-1 h-9 shrink-0 rounded-[8px] border border-line-2 bg-field px-3 text-[14px] outline-none placeholder:text-faint focus:shadow-focus focus-visible:outline-none"
        />
      )}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
        {(profile.spaces.length > 0 || onReporting) && <div className={section}>Espace</div>}
        {onReporting && (
          <button type="button" onClick={onReporting} aria-current={reportingActive ? "page" : undefined}
            className={`${row} ${reportingActive ? "bg-raised !text-ink font-medium" : ""}`}>
            <ChartLineUp size={drawer ? 19 : 16} className={reportingActive ? "text-violet" : "text-ink-3"} aria-hidden />
            Reportings
          </button>
        )}
        {profile.spaces.map((s) => {
          const n = s.counter ? counters[s.counter] : undefined;
          return (
            <button key={s.key} type="button" onClick={() => onSpace(s)} className={row}>
              <NamedIcon name={s.icon} size={drawer ? 19 : 16} className="text-ink-3" />
              {s.label}
              {n ? (
                <span className="num ml-auto rounded-full bg-violet/15 px-2 py-px text-[11.5px] font-semibold text-violet" aria-label={`${n} à traiter`}>
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
        <div className={section}>
          Récents
          {recents.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Effacer l'historique"
              title="Effacer l'historique"
              className="-my-1 -mr-1.5 flex h-7 w-7 items-center justify-center rounded-[6px] text-faint normal-case tracking-normal hover:bg-raised hover:text-ink-2"
            >
              <Trash size={15} aria-hidden />
            </button>
          )}
        </div>
        {shown.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onOpen(r.id)}
            aria-current={r.id === activeId ? "page" : undefined}
            className={`${row} ${r.id === activeId ? "bg-raised !text-ink" : ""}`}
          >
            <span className="min-w-0 flex-1 truncate">{r.title}</span>
            {r.id === busyId && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-label="Réponse en cours" />}
          </button>
        ))}
        {shown.length === 0 && (
          <p className="shrink-0 px-2.5 pt-1 text-[13px] text-muted">{search ? "Aucun résultat." : "Aucune conversation."}</p>
        )}
      </div>
      {drawer && (
        <div className="mt-2 flex shrink-0 items-center gap-2 px-1">
          <button type="button" onClick={onNew} className="btn-accent flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-semibold">
            <NotePencil size={18} aria-hidden />
            Nouvelle conversation
          </button>
          <button type="button" onClick={onSettings} aria-label="Paramètres" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line-2 text-ink-2 hover:bg-raised">
            <GearSix size={20} aria-hidden />
          </button>
        </div>
      )}
      <div className="mt-2 shrink-0 border-t border-line pt-2">
        <AccountMenu profile={profile} theme={theme} onTheme={onTheme} onLogout={onLogout} onSettings={onSettings} />
      </div>
    </aside>
  );
}

// ------------------------------------------------------------------ suggestions d'accueil : alerte, espaces du rôle, action principale
type Suggestion = { key: string; label: string; icon: string; count?: number; action: Action; alert?: boolean };
const PRIMARY = ["/vente", "/encaisser", "/stock", "/installation"]; // action principale du rôle, par ordre de préférence

function homeSuggestions(profile: Profile, home: Home | null): Suggestion[] {
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (s: Suggestion) => {
    if (seen.has(s.action.message)) return;
    seen.add(s.action.message);
    out.push(s);
  };
  if (home?.alert)
    add({ key: "alerte", label: "Articles à surveiller", icon: "warning", count: home.alert.count, alert: true,
      action: { label: "Articles à surveiller", message: home.alert.message } });
  for (const s of profile.spaces) {
    const n = s.counter ? home?.counters[s.counter] : undefined;
    add({ key: s.key, label: s.counter === "factures" ? "Factures à encaisser" : s.key === "stock" ? "Stock à surveiller" : s.label === "Ventes" ? "Ventes du jour" : s.label === "Bénéfice" ? "Bénéfice du mois" : s.label,
      icon: s.icon, count: n || undefined, action: { label: s.label, message: s.message } });
  }
  const cmd = PRIMARY.map((c) => profile.commands.find((x) => x.cmd === c)).find(Boolean);
  if (cmd) add({ key: "primary", label: cmd.label, icon: "plus", action: { label: cmd.label, message: cmd.text, prefill: !/[?]$/.test(cmd.text) } });
  for (const a of profile.starters) add({ key: a.label, label: a.label, icon: "arrow", action: a });
  return out.slice(0, 5);
}

function SuggestionIcon({ name, alert }: { name: string; alert?: boolean }) {
  if (name === "warning") return <Warning size={18} className={alert ? "text-warn" : "text-ink-3"} aria-hidden />;
  if (name === "plus") return <NotePencil size={18} className="text-violet" aria-hidden />;
  if (name === "arrow") return <ArrowRight size={18} className="text-ink-3" aria-hidden />;
  return <NamedIcon name={name} size={18} className="text-ink-3" />;
}

// ------------------------------------------------------------------ conversation vide : accueil (ordinateur)
export function Empty({ profile, home, onAction, children }: { profile: Profile; home: Home | null; onAction: (a: Action) => void; children?: React.ReactNode }) {
  const first = profile.user.name.split(/\s+/)[0];
  const items = homeSuggestions(profile, home);
  return (
    <div className="flex flex-1 flex-col items-center justify-center pb-[10vh] text-center">
      <div className="orb-glow rounded-full">
        <Orb size={44} />
      </div>
      <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.015em]">Bonjour, {first}</h1>
      <p className="mt-1.5 text-[14.5px] text-ink-3">Stock, ventes et factures, en direct d'Axelor.</p>
      <div className="mt-7 w-full text-left">{children}</div>
      <div className="mt-4 flex max-w-[640px] flex-wrap justify-center gap-2">
        {items.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => onAction(s.action)}
            className="flex h-9 items-center gap-2 rounded-full border border-line-2 px-3.5 text-[13px] text-ink-2 transition duration-150 hover:bg-raised hover:text-ink"
          >
            <SuggestionIcon name={s.icon} alert={s.alert} />
            {s.label}
            {s.count ? <span className="num rounded-full bg-violet/15 px-2 py-px text-[12px] font-semibold text-violet">{s.count}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ accueil du téléphone : accroche au centre, suggestions au-dessus de la saisie
export function MobileHome({ profile, home, onAction, onReporting }: { profile: Profile; home: Home | null; onAction: (a: Action) => void; onReporting?: () => void }) {
  const first = profile.user.name.split(/\s+/)[0];
  const items = homeSuggestions(profile, home);
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="orb-glow rounded-full">
          <Orb size={40} />
        </div>
        <h1 className="mt-5 text-[24px] font-semibold leading-[1.2] tracking-[-0.015em]">Bonjour, {first}</h1>
        <p className="mt-1.5 text-[14px] text-muted">Stock, ventes et factures, en direct d'Axelor.</p>
      </div>
      <ul className="flex flex-col" aria-label="Suggestions">
        {onReporting && (
          <li className="border-b border-line">
            <button type="button" onClick={onReporting} className="flex h-[52px] w-full items-center gap-3.5 px-1 text-left">
              <ChartLineUp size={18} className="text-violet" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[15px] text-ink">Reportings · le point du jour</span>
              <CaretRight size={15} className="text-faint" aria-hidden />
            </button>
          </li>
        )}
        {items.map((s) => (
          <li key={s.key} className="border-b border-line last:border-0">
            <button type="button" onClick={() => onAction(s.action)} className="flex h-[52px] w-full items-center gap-3.5 px-1 text-left">
              <SuggestionIcon name={s.icon} alert={s.alert} />
              <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{s.label}</span>
              {s.count ? (
                <span className={`num rounded-full px-2 py-px text-[12px] font-semibold ${s.alert ? "bg-orange/15 text-warn" : "bg-violet/15 text-violet"}`}>{s.count}</span>
              ) : null}
              <CaretRight size={15} className="text-faint" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
