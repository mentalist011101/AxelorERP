import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, DotsThree, MagnifyingGlass, Moon, NotePencil, SignOut, Sun, X } from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { Action, Home, Profile, Recent, Space } from "../types";
import { NamedIcon } from "./Icon";
import { Orb } from "./Orb";

const initial = (name: string) => (name.trim()[0] || "?").toUpperCase();

// ------------------------------------------------------------------ accueil avant connexion (téléphone)
export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <main className="mx-auto flex min-h-full max-w-[420px] flex-col items-center px-6 pb-8 pt-[18vh]">
      <Orb size={120} />
      <h1 className="mt-8 text-center text-[22px] font-medium tracking-[-0.01em]">Assistant DLEC</h1>
      <p className="mt-2 text-center text-[14px] leading-[1.6] text-ink-3">
        Stock, ventes, factures et encaissements : demandez comme à un collègue.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="mt-auto flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-btn text-[14px] font-medium text-btn-ink"
      >
        Commencer
        <ArrowRight size={15} aria-hidden />
      </button>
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

// ------------------------------------------------------------------ menu du compte (« … ») : thème, déconnexion
function AccountMenu({ theme, onTheme, onLogout }: { theme: string; onTheme: () => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const item = "flex h-8 w-full items-center gap-2 rounded-[6px] px-2 text-left text-[13px] text-ink-2 hover:bg-raised";
  return (
    <div className="relative">
      <button type="button" aria-label="Menu du compte" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-3 hover:bg-raised hover:text-ink-2">
        <DotsThree size={16} weight="bold" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div role="menu" className="rise absolute bottom-full right-0 z-20 mb-2 w-[200px] rounded-[10px] border border-line-2 bg-side p-1 shadow-soft">
            <button type="button" role="menuitem" className={item} onClick={() => { onTheme(); setOpen(false); }}>
              {theme === "dark" ? <Sun size={15} className="text-ink-3" /> : <Moon size={15} className="text-ink-3" />}
              {theme === "dark" ? "Thème clair" : "Thème sombre"}
            </button>
            <button type="button" role="menuitem" className={item} onClick={onLogout}>
              <SignOut size={15} className="text-ink-3" />
              Se déconnecter
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ barre latérale (232 px ; tiroir sur téléphone)
function groupRecents(recents: Recent[]) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = day(new Date());
  const groups: { label: string; items: Recent[] }[] = [
    { label: "Aujourd'hui", items: [] },
    { label: "Hier", items: [] },
    { label: "7 derniers jours", items: [] },
    { label: "Plus ancien", items: [] },
  ];
  for (const r of recents) {
    const diff = Math.round((today - day(new Date(r.updated))) / 86_400_000);
    groups[diff <= 0 ? 0 : diff === 1 ? 1 : diff < 7 ? 2 : 3].items.push(r);
  }
  return groups.filter((g) => g.items.length);
}

export function Sidebar({
  profile,
  recents,
  activeId,
  counters,
  slow,
  onNew,
  onSpace,
  onOpen,
  onLogout,
  theme,
  onTheme,
  onClose,
}: {
  profile: Profile;
  recents: Recent[];
  activeId: string | null;
  counters: Record<string, number>;
  slow: boolean;
  onNew: () => void;
  onSpace: (s: Space) => void;
  onOpen: (id: string) => void;
  onLogout: () => void;
  theme: string;
  onTheme: () => void;
  onClose?: () => void;
}) {
  const [search, setSearch] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const shown = recents.filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()));
  const row = "flex h-[30px] w-full items-center gap-2.5 rounded-[6px] px-2 text-left text-[13px] text-ink-2 hover:bg-raised";
  const section = "px-2 pb-1 pt-4 text-[11px] text-faint";

  // raccourcis clavier : N (nouvelle conversation, hors saisie) et ⌘K / Ctrl+K (rechercher)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName || "");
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
    <aside className={`flex h-full w-[232px] shrink-0 flex-col border-r border-line bg-side px-2 py-2.5 ${onClose ? "slide-in" : ""}`} aria-label="Menu">
      <div className="mb-2 flex h-9 items-center gap-2 px-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-[6px] bg-chip text-[11px] text-ink-2" aria-hidden>
          {initial(profile.user.company || "D")}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{profile.user.company || "DLEC"}</span>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-3 hover:bg-raised">
            <X size={15} />
          </button>
        )}
      </div>
      <button type="button" onClick={onNew} className={row}>
        <NotePencil size={15} className="text-ink-3" aria-hidden />
        Nouvelle conversation
        <span className="ml-auto font-mono text-[11px] text-faint">N</span>
      </button>
      <button type="button" onClick={() => setSearch(search === null ? "" : null)} aria-expanded={search !== null} className={row}>
        <MagnifyingGlass size={15} className="text-ink-3" aria-hidden />
        Rechercher
        <span className="ml-auto font-mono text-[11px] text-faint">⌘K</span>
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
          className="mx-1 mt-1 h-8 rounded-[6px] border border-line-2 bg-field px-2.5 text-[13px] outline-none placeholder:text-faint focus:shadow-focus focus-visible:outline-none"
        />
      )}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
        {profile.spaces.length > 0 && <div className={section}>Espace</div>}
        {profile.spaces.map((s) => {
          const n = s.counter ? counters[s.counter] : undefined;
          return (
            <button key={s.key} type="button" onClick={() => onSpace(s)} className={row}>
              <NamedIcon name={s.icon} size={15} className="text-ink-3" />
              {s.label}
              {n ? (
                <span className="num ml-auto rounded-[4px] bg-chip px-1.5 text-[11.5px] text-ink-3" aria-label={`${n} à traiter`}>
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
        {groupRecents(shown).map((g) => (
          <div key={g.label}>
            <div className={section}>{g.label}</div>
            {g.items.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpen(r.id)}
                aria-current={r.id === activeId ? "page" : undefined}
                className={`block h-[30px] w-full truncate rounded-[6px] px-2 text-left text-[13px] ${
                  r.id === activeId ? "bg-raised text-ink" : "text-ink-3 hover:bg-raised hover:text-ink-2"
                }`}
              >
                {r.title}
              </button>
            ))}
          </div>
        ))}
        {shown.length === 0 && (
          <p className="px-2 pt-4 text-[12.5px] text-muted">{search ? "Aucun résultat." : "Aucune conversation."}</p>
        )}
      </div>
      <div className="mt-1 flex items-center gap-2.5 border-t border-line px-2 pb-1 pt-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-avatar text-[11px] text-ink-2" aria-hidden>
          {initial(profile.user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] font-medium">{profile.user.name}</div>
          <div className="truncate text-[11.5px] text-muted">{profile.user.role_label}</div>
        </div>
        <span
          className={`h-[7px] w-[7px] shrink-0 rounded-full ${slow ? "bg-warn-bar" : "bg-ok"}`}
          role="img"
          aria-label={slow ? "Axelor connecté, réponses lentes" : "Axelor connecté"}
          title={slow ? "Axelor connecté, réponses lentes" : "Axelor connecté"}
        />
        <AccountMenu theme={theme} onTheme={onTheme} onLogout={onLogout} />
      </div>
    </aside>
  );
}

// ------------------------------------------------------------------ conversation vide : accueil
export function Empty({
  profile,
  home,
  mobile,
  onAction,
  recents,
  onOpen,
}: {
  profile: Profile;
  home: Home | null;
  mobile: boolean;
  onAction: (a: Action) => void;
  recents: Recent[];
  onOpen: (id: string) => void;
}) {
  const first = profile.user.name.split(/\s+/)[0];
  return (
    <div className={`flex flex-1 flex-col ${mobile ? "items-center pt-[8vh]" : "justify-center pb-[8vh]"}`}>
      <div className={`flex flex-col ${mobile ? "items-center text-center" : ""}`}>
        <Orb size={mobile ? 120 : 40} />
        <h1 className={`${mobile ? "mt-7" : "mt-5"} text-[20px] font-medium tracking-[-0.01em]`}>Bonjour, {first}</h1>
        <p className="mt-1 text-[14px] text-ink-3">Que voulez-vous savoir ou faire ?</p>
      </div>
      <div className={`mt-6 flex w-full flex-col ${mobile ? "max-w-[420px]" : ""}`}>
        {home?.alert && (
          <button
            type="button"
            onClick={() => onAction({ label: "Voir", message: home.alert!.message })}
            className="flex min-h-[40px] items-center gap-2.5 border-b border-line-soft py-2 text-left hover:text-ink"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn-bar" aria-hidden />
            <span className="flex-1 truncate text-ink-2">{home.alert.headline}</span>
            <span className="num shrink-0 text-[12px] text-muted">
              {home.alert.count} à surveiller
            </span>
          </button>
        )}
        {profile.starters.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => onAction(a)}
            className="group flex min-h-[40px] items-center gap-2.5 border-b border-line-soft py-2 text-left text-ink-2 hover:text-ink"
          >
            <ArrowRight size={13} className="shrink-0 text-faint group-hover:text-ink-3" aria-hidden />
            <span className="flex-1 truncate">{a.label}</span>
          </button>
        ))}
      </div>
      {mobile && recents.length > 0 && (
        <div className="mt-6 w-full max-w-[420px]">
          <div className="pb-1 text-[11px] text-faint">Récents</div>
          {recents.slice(0, 4).map((r) => (
            <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="block h-9 w-full truncate text-left text-[13px] text-ink-3">
              {r.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
