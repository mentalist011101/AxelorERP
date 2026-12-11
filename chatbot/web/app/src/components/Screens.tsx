import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, DotsThree, GearSix, MagnifyingGlass, Moon, NotePencil, Plus, SignOut, Sun, X } from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { Action, Home, Profile, Recent, Space } from "../types";
import { NamedIcon } from "./Icon";
import { Orb } from "./Orb";

const initial = (name: string) => (name.trim()[0] || "?").toUpperCase();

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

// ------------------------------------------------------------------ menu du compte (« … ») : thème, déconnexion
function AccountMenu({ theme, onTheme, onLogout, onSettings }: { theme: string; onTheme: () => void; onLogout: () => void; onSettings: () => void }) {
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
          <div role="menu" className="rise absolute bottom-full right-0 z-20 mb-2 w-[200px] rounded-[10px] border border-line-2 bg-side p-1 shadow-float">
            <button type="button" role="menuitem" className={item} onClick={() => { onSettings(); setOpen(false); }}>
              <GearSix size={15} className="text-ink-3" />
              Paramètres
            </button>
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
  onSettings,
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
  onSettings: () => void;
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
        <AccountMenu theme={theme} onTheme={onTheme} onLogout={onLogout} onSettings={onSettings} />
      </div>
    </aside>
  );
}

// ------------------------------------------------------------------ conversation vide : accueil (ordinateur)
export function Empty({ profile, home, onAction }: { profile: Profile; home: Home | null; onAction: (a: Action) => void }) {
  const first = profile.user.name.split(/\s+/)[0];
  return (
    <div className="flex flex-1 flex-col justify-center pb-[8vh]">
      <Orb size={44} />
      <h1 className="mt-5 text-[24px] font-semibold tracking-[-0.01em]">Bonjour, {first}</h1>
      <p className="mt-1 text-[14.5px] text-ink-3">Que voulez-vous savoir ou faire ?</p>
      <div className="mt-6 flex flex-col gap-2">
        {home?.alert && (
          <button
            type="button"
            onClick={() => onAction({ label: "Voir", message: home.alert!.message })}
            className="card tone-orange flex min-h-[52px] items-center gap-3 !rounded-[12px] px-3.5 text-left"
          >
            <span className="badge-icon num flex h-7 min-w-[28px] items-center justify-center rounded-[8px] px-1.5 font-display text-[13px] font-bold">
              {home.alert.count}
            </span>
            <span className="flex-1 truncate text-ink">{home.alert.headline}</span>
            <span className="shrink-0 text-[12.5px] font-medium tone-text">à surveiller</span>
          </button>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {profile.starters.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => onAction(a)}
              className="group flex h-9 items-center gap-2 rounded-full border border-line-btn bg-card px-3.5 text-[13px] text-ink-2 shadow-card transition duration-150 hover:text-ink"
            >
              <ArrowRight size={13} className="text-faint group-hover:text-ink-3" aria-hidden />
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ accueil du téléphone (maquette MobileHome)
const TILE_TONE: Record<string, string> = {
  package: "tone-violet",
  "chart-bar": "tone-green",
  receipt: "tone-orange",
  money: "tone-orange",
  "trend-up": "tone-blue",
  "list-checks": "tone-pink",
};
const FILTERS: { label: string; re: RegExp | null }[] = [
  { label: "Tout", re: null },
  { label: "Stock", re: /stock|rupture|article|mouvement|inventaire|sorti/i },
  { label: "Ventes", re: /vente|vendu|devis|commande|client|dv\d|bénéfice|livr/i },
  { label: "Factures", re: /factur|encaiss|paiement|fc\d|impay/i },
];
const PRIMARY = ["/vente", "/encaisser", "/stock", "/installation"]; // action principale du rôle, par ordre de préférence

function ago(iso: string) {
  const d = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (days <= 0) return `Aujourd'hui · ${time}`;
  if (days === 1) return `Hier · ${time}`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
}

export function MobileHome({
  profile,
  home,
  recents,
  onAction,
  onOpen,
  onAll,
  onSettings,
}: {
  profile: Profile;
  home: Home | null;
  recents: Recent[];
  onAction: (a: Action) => void;
  onOpen: (id: string) => void;
  onAll: () => void;
  onSettings: () => void;
}) {
  const [filter, setFilter] = useState(0);
  const first = profile.user.name.split(/\s+/)[0];
  const cmd = PRIMARY.map((c) => profile.commands.find((x) => x.cmd === c)).find(Boolean);
  const primary: Action | null = cmd ? { label: cmd.label, message: cmd.text, prefill: !/[?]$/.test(cmd.text) } : null;
  const spaces = profile.spaces.slice(0, primary ? 3 : 4);
  const odd = (spaces.length + (primary ? 1 : 0)) % 2 === 1;
  const re = FILTERS[filter].re;
  const shown = recents.filter((r) => !re || re.test(r.title)).slice(0, 5);
  const round = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-ink shadow-card";
  return (
    <div className="flex flex-1 flex-col gap-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[26px] font-bold tracking-[-0.01em]">Bonjour, {first}</h1>
          <p className="mt-1 text-[14px] text-muted">Comment puis-je vous aider ?</p>
        </div>
        <button type="button" onClick={onSettings} aria-label="Paramètres" className={round}>
          <GearSix size={19} aria-hidden />
        </button>
      </div>

      {home?.alert && (
        <section aria-label="Alerte du jour" className="flex items-center gap-3.5 rounded-[20px] bg-card p-3.5 shadow-card">
          <div className="orb flex !h-[92px] !w-[92px] shrink-0 gap-3 !rounded-[18px]" aria-hidden>
            <span className="orb-eye h-[17px] w-[11px]" />
            <span className="orb-eye h-[17px] w-[11px]" />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="text-[12px] font-semibold text-violet">
              {home.alert.count} article{home.alert.count > 1 ? "s" : ""} à surveiller
            </div>
            <div className="text-[15px] font-semibold leading-[1.3]">{home.alert.headline}</div>
            <button
              type="button"
              onClick={() => onAction({ label: "Voir le stock", message: home.alert!.message })}
              className="self-start rounded-full border border-violet/35 px-3 py-1.5 text-[12px] font-semibold text-violet"
            >
              Voir le stock
            </button>
          </div>
        </section>
      )}

      {(spaces.length > 0 || primary) && (
        <div className="grid grid-cols-2 gap-3">
          {spaces.map((s) => {
            const n = s.counter ? home?.counters[s.counter] : undefined;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => onAction({ label: s.label, message: s.message })}
                className={`${TILE_TONE[s.icon] || "tone-violet"} flex flex-col gap-[18px] rounded-[18px] bg-card p-3.5 text-left shadow-card`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="badge-icon flex h-8 w-8 items-center justify-center rounded-[10px]">
                    <NamedIcon name={s.icon} size={17} />
                  </span>
                  {n ? <span className="num font-display text-[18px] font-bold tone-text">{n}</span> : null}
                </span>
                <span className="text-[14px] font-semibold text-ink">{s.label}</span>
              </button>
            );
          })}
          {primary && (
            <button
              type="button"
              onClick={() => onAction(primary)}
              className={`grad-btn flex gap-[18px] rounded-[18px] p-3.5 text-left shadow-float ${odd ? "col-span-2 flex-row items-center" : "flex-col"}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/20">
                <Plus size={17} weight="bold" aria-hidden />
              </span>
              <span className="text-[14px] font-semibold">{primary.label}</span>
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">Historique</h2>
          <button type="button" onClick={onAll} className="text-[13px] font-medium text-violet">
            Tout voir
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Filtrer l'historique">
          {FILTERS.map((f, i) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={i === filter}
              onClick={() => setFilter(i)}
              className={`h-[33px] shrink-0 rounded-full px-3.5 text-[13px] ${i === filter ? "bg-violet font-semibold text-white" : "bg-chip text-ink-2"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col">
          {shown.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onOpen(r.id)}
              className="flex flex-col gap-1 border-b border-line py-3 text-left last:border-0"
            >
              <span className="w-full truncate text-[14px] font-semibold text-ink">{r.title}</span>
              <span className="text-[13px] text-muted">{ago(r.updated)}</span>
            </button>
          ))}
          {shown.length === 0 && <p className="py-3 text-[13px] text-muted">{recents.length ? "Rien dans cette rubrique." : "Aucune conversation pour l'instant."}</p>}
        </div>
      </div>
    </div>
  );
}
