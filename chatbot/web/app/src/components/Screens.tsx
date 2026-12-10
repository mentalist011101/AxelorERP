import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  MagnifyingGlass,
  Moon,
  NotePencil,
  SidebarSimple,
  SignOut,
  Sun,
} from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { Profile, Recent, Shortcut } from "../types";
import { ACCENT, ShortcutIcon } from "./Icon";
import { Orb } from "./Orb";

export function ThemeButton({ theme, onToggle, className = "" }: { theme: string; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-bubble ${className}`}
    >
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// ------------------------------------------------------------------ accueil (téléphone)
export function Welcome({ onStart, theme, onTheme }: { onStart: () => void; theme: string; onTheme: () => void }) {
  return (
    <main className="mx-auto flex min-h-full max-w-[480px] flex-col items-center gap-9 px-7 pb-10 pt-[72px]">
      <ThemeButton theme={theme} onToggle={onTheme} className="absolute right-3 top-3" />
      <h1 className="text-center text-[34px] font-semibold leading-[1.18] tracking-[-0.02em]">
        Votre <span className="text-accent">assistant</span> pour gérer la boutique
      </h1>
      <div className="relative flex h-[260px] w-[240px] items-center justify-center">
        <div className="absolute left-[-6px] top-1.5 rounded-[16px_16px_16px_4px] bg-panel px-4 py-2.5 text-[15px] shadow-soft">
          Bonjour !
        </div>
        <Orb size={200} />
      </div>
      <p className="mt-auto text-center text-[15px] leading-[1.55] text-muted">
        Stock, ventes, factures et encaissements : posez votre question comme à un collègue.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center justify-center gap-2.5 rounded-full bg-panel p-[18px] text-[16px] font-semibold shadow-soft"
      >
        Commencer
        <ArrowRight size={20} aria-hidden />
      </button>
    </main>
  );
}

// ------------------------------------------------------------------ connexion
const FIELD =
  "min-h-[48px] rounded-xl border border-line-strong bg-field px-4 text-[15px] outline-none focus:border-accent";

export function Login({ onLogged, theme, onTheme }: { onLogged: (p: Profile) => void; theme: string; onTheme: () => void }) {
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
      <ThemeButton theme={theme} onToggle={onTheme} className="absolute right-3 top-3" />
      <form className="flex w-full max-w-[380px] flex-col gap-4" onSubmit={submit}>
        <div className="mb-2 flex flex-col items-center gap-4">
          <Orb size={72} />
          <h1 className="text-center text-[24px] font-semibold">
            {step === "password" ? "Assistant DLEC" : "Code de vérification"}
          </h1>
          <p className="text-center text-[14px] text-muted">
            {step === "password"
              ? "Connectez-vous avec votre compte Axelor."
              : recovery
                ? "Saisissez un de vos codes de secours. Chaque code ne sert qu'une fois."
                : "Ouvrez votre application d'authentification et saisissez le code à 6 chiffres."}
          </p>
        </div>
        {step === "password" ? (
          <>
            <label className="flex flex-col gap-1.5 text-[14px]">
              Identifiant
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={FIELD}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[14px]">
              Mot de passe
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={FIELD}
              />
            </label>
          </>
        ) : (
          <label className="flex flex-col gap-1.5 text-[14px]">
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
              className={`${FIELD} tracking-[0.2em]`}
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-[14px] text-danger">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 min-h-[48px] rounded-xl bg-accent-btn text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {step === "password" ? (pending ? "Connexion…" : "Se connecter") : pending ? "Vérification…" : "Vérifier"}
        </button>
        {step === "code" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <button
              type="button"
              onClick={() => {
                setRecovery((r) => !r);
                setCode("");
                setError(null);
              }}
              className="min-h-[44px] rounded-lg px-2 text-accent underline-offset-4 hover:underline"
            >
              {recovery ? "Utiliser l'application" : "Utiliser un code de secours"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("password");
                setRecovery(false);
                setError(null);
              }}
              className="min-h-[44px] rounded-lg px-2 text-muted underline-offset-4 hover:underline"
            >
              Retour
            </button>
          </div>
        )}
      </form>
    </main>
  );
}

// ------------------------------------------------------------------ barre latérale (ordinateur)
export function Sidebar({
  profile,
  recents,
  activeId,
  onNew,
  onShortcut,
  onOpen,
  onCollapse,
  onLogout,
  theme,
  onTheme,
}: {
  profile: Profile;
  recents: Recent[];
  activeId: string | null;
  onNew: () => void;
  onShortcut: (s: Shortcut) => void;
  onOpen: (id: string) => void;
  onCollapse: () => void;
  onLogout: () => void;
  theme: string;
  onTheme: () => void;
}) {
  const [search, setSearch] = useState<string | null>(null);
  const shown = recents.filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()));
  const item = "flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[14px] hover:bg-bubble";
  return (
    <aside className="flex w-[248px] shrink-0 flex-col gap-1 border-r border-line px-3 py-[18px]" aria-label="Menu">
      <div className="flex items-center justify-between px-1.5 pb-[18px]">
        <div className="flex items-center gap-2.5">
          <Orb size={28} />
          <span className="text-[15px] font-semibold">DLEC</span>
        </div>
        <button type="button" onClick={onCollapse} aria-label="Replier le menu" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-bubble">
          <SidebarSimple size={18} />
        </button>
      </div>
      <button type="button" onClick={onNew} className={`${item} font-semibold`}>
        <NotePencil size={17} aria-hidden />
        Nouvelle conversation
      </button>
      <button
        type="button"
        onClick={() => setSearch(search === null ? "" : null)}
        aria-expanded={search !== null}
        className={`${item} font-semibold`}
      >
        <MagnifyingGlass size={17} aria-hidden />
        Rechercher
      </button>
      {search !== null && (
        <input
          autoFocus
          aria-label="Rechercher dans les conversations"
          placeholder="Titre de la conversation…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mx-1 min-h-[40px] rounded-lg border border-line-strong bg-field px-3 text-[13px] outline-none focus:border-accent"
        />
      )}
      {profile.shortcuts.length > 0 && (
        <div className="px-2.5 pb-1.5 pt-[18px] text-[11px] tracking-[.08em] text-muted">RACCOURCIS</div>
      )}
      {profile.shortcuts.map((s) => (
        <button key={s.label} type="button" onClick={() => onShortcut(s)} className={item}>
          <span className={`h-2 w-2 rounded-full ${ACCENT[s.accent]?.dot || "bg-accent"}`} aria-hidden />
          {s.label}
        </button>
      ))}
      <div className="px-2.5 pb-1.5 pt-[18px] text-[11px] tracking-[.08em] text-muted">RÉCENTS</div>
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1">
        {shown.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onOpen(r.id)}
            aria-current={r.id === activeId ? "page" : undefined}
            className={`min-h-[36px] truncate rounded-lg px-2.5 text-left text-[13px] ${
              r.id === activeId ? "bg-bubble text-ink" : "text-ink-2 hover:bg-bubble"
            }`}
          >
            {r.title}
          </button>
        ))}
        {shown.length === 0 && <p className="px-2.5 text-[13px] text-muted">{search ? "Aucun résultat." : "Aucune conversation."}</p>}
      </div>
      <div className="mt-2 border-t border-line px-1 pt-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/25 text-[12px] font-semibold" aria-hidden>
            {initials(profile.user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold">
              {profile.user.name} · {profile.user.role_label}
            </div>
            <div className="truncate text-[12px] text-muted">{profile.user.company || "DLEC"}</div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <ThemeButton theme={theme} onToggle={onTheme} />
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 text-[13px] text-ink-2 hover:bg-bubble"
          >
            <SignOut size={18} aria-hidden />
            Se déconnecter
          </button>
        </div>
      </div>
    </aside>
  );
}

// ------------------------------------------------------------------ accueil connecté (téléphone)
export function MobileHome({
  profile,
  recents,
  onShortcut,
  onAsk,
  onOpen,
  onLogout,
  theme,
  onTheme,
  composer,
}: {
  profile: Profile;
  recents: Recent[];
  onShortcut: (s: Shortcut) => void;
  onAsk: (text: string) => void;
  onOpen: (id: string) => void;
  onLogout: () => void;
  theme: string;
  onTheme: () => void;
  composer: React.ReactNode;
}) {
  const [alert, setAlert] = useState<{ count: number; headline: string; message: string } | null>(null);
  useEffect(() => {
    api
      .home()
      .then((h) => setAlert(h.alert))
      .catch(() => setAlert(null));
  }, []);
  const first = profile.user.name;
  return (
    <main className="mx-auto flex min-h-full max-w-[560px] flex-col gap-[18px] px-[18px] pb-[18px] pt-10">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[26px] font-semibold">Bonjour, {first}</h1>
          <div className="mt-1 text-[14px] text-muted">Comment puis-je vous aider ?</div>
        </div>
        <div className="flex">
          <ThemeButton theme={theme} onToggle={onTheme} className="bg-panel shadow-soft" />
          <button type="button" onClick={onLogout} aria-label="Se déconnecter" className="ml-2 flex h-11 w-11 items-center justify-center rounded-full bg-panel text-ink-2 shadow-soft">
            <SignOut size={18} />
          </button>
        </div>
      </div>
      {alert && (
        <section aria-label="Alerte du jour" className="flex items-center gap-3.5 rounded-[20px] bg-panel p-3.5 shadow-soft">
          <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-[18px] bg-bubble">
            <Orb size={64} />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="text-[12px] font-semibold text-accent">
              {alert.count} article{alert.count > 1 ? "s" : ""} à surveiller
            </div>
            <div className="text-[15px] font-semibold leading-snug">{alert.headline}</div>
            <button
              type="button"
              onClick={() => onAsk(alert.message)}
              className="min-h-[36px] self-start rounded-full border border-accent/40 px-3 text-[12px] font-semibold text-accent"
            >
              Voir le stock
            </button>
          </div>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3">
        {profile.shortcuts.map((s, i) => {
          const last = i === profile.shortcuts.length - 1;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onShortcut(s)}
              className={`flex min-h-[96px] flex-col items-start gap-[18px] rounded-[18px] p-3.5 text-left shadow-soft ${
                last ? "bg-accent-btn text-white" : "bg-panel"
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-[10px] ${last ? "bg-white/20" : ACCENT[s.accent]?.tile || "bg-accent/15"}`}
              >
                <ShortcutIcon name={s.icon} size={18} className={last ? "text-white" : ACCENT[s.accent]?.ink} />
              </span>
              <span className="text-[14px] font-semibold">{s.label}</span>
            </button>
          );
        })}
      </div>
      <h2 className="text-[17px] font-semibold">Historique</h2>
      <div className="flex flex-col">
        {recents.slice(0, 5).map((r) => (
          <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="flex min-h-[48px] flex-col justify-center border-b border-line py-2 text-left">
            <span className="truncate text-[14px] font-semibold">{r.title}</span>
            <span className="text-[12px] text-muted">
              {new Date(r.updated).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
            </span>
          </button>
        ))}
        {recents.length === 0 && <p className="text-[13px] text-muted">Vos conversations apparaîtront ici.</p>}
      </div>
      <div className="mt-auto pt-2">{composer}</div>
    </main>
  );
}
