import { useEffect, useState } from "react";
import {
  ArrowSquareOut,
  CaretLeft,
  CaretRight,
  ChatCircleText,
  Info,
  PaintBrush,
  ShieldCheck,
  SignOut,
  SpeakerHigh,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import type { Profile } from "../types";
import type { Settings } from "../settings";
import { Orb } from "./Orb";

type Props = {
  profile: Profile;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onLogout: () => void;
  onClose: () => void;
  mobile: boolean;
};

const TONES: Record<string, string> = { apparence: "tone-violet", conversation: "tone-blue", voix: "tone-pink", compte: "tone-green", apropos: "tone-orange" };
const SECTIONS = [
  { key: "apparence", label: "Apparence", Icon: PaintBrush },
  { key: "conversation", label: "Conversation", Icon: ChatCircleText },
  { key: "voix", label: "Voix", Icon: SpeakerHigh },
  { key: "compte", label: "Compte et sécurité", Icon: UserCircle },
  { key: "apropos", label: "À propos", Icon: Info },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

const PROVIDER: Record<string, string> = {
  anthropic: "Anthropic (Claude)",
  gemini: "Google Gemini",
  groq: "Groq",
  openrouter: "OpenRouter",
  hf: "Hugging Face",
};

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-line-soft py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="text-[14px] font-medium text-ink">{title}</div>
        {hint && <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-0.5 rounded-[10px] bg-seg p-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded-[8px] px-3 text-[13px] transition-colors duration-150 ${
            o.value === value ? "bg-seg-on font-medium text-ink shadow-float" : "text-ink-3 hover:text-ink-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition-colors duration-150 ${checked ? "grad-btn" : "bg-gauge"}`}
    >
      <span className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-[left] duration-150 ${checked ? "left-[23px]" : "left-[3px]"}`} />
    </button>
  );
}

function ThemeCard({ kind, active, onClick }: { kind: "systeme" | "clair" | "sombre"; active: boolean; onClick: () => void }) {
  const dark = kind === "sombre";
  const half = kind === "systeme";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex w-[104px] flex-col gap-2 rounded-[12px] p-1.5 text-left text-[12.5px] transition-shadow ${active ? "ring-2 ring-violet" : "ring-1 ring-line"}`}
    >
      <span className="relative block h-[62px] w-full overflow-hidden rounded-[8px]" style={{ background: dark ? "#0c0c0e" : "#f4f4f8" }} aria-hidden>
        {half && <span className="absolute inset-y-0 right-0 w-1/2" style={{ background: "#0c0c0e" }} />}
        <span className="absolute left-2 top-2 h-2 w-8 rounded-full" style={{ background: dark ? "#2a2a31" : "#dcdbe6" }} />
        <span className="absolute left-2 top-6 h-6 w-[60%] rounded-[5px]" style={{ background: dark ? "#1c1c21" : "#fff" }} />
        <span className="orb absolute bottom-2 right-2 h-3.5 w-3.5" />
      </span>
      <span className={`px-1 ${active ? "font-medium text-ink" : "text-ink-3"}`}>
        {kind === "systeme" ? "Automatique" : kind === "clair" ? "Clair" : "Sombre"}
      </span>
    </button>
  );
}

export function SettingsDialog({ profile, settings, onChange, onLogout, onClose, mobile }: Props) {
  const [section, setSection] = useState<Section | null>(mobile ? null : "apparence");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!canSpeak) return;
    const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("fr")));
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [canSpeak]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);

  const test = () => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance("Il reste vingt vélos adultes, dont trois en boutique.");
    u.lang = "fr-FR";
    u.rate = settings.rate;
    const v = voices.find((x) => x.name === settings.voice);
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  };

  const providers = profile.assistant?.providers || [];
  const body = (s: Section) => {
    switch (s) {
      case "apparence":
        return (
          <>
            <Row title="Thème" hint="Automatique : sombre sur ordinateur, clair sur téléphone.">
              <div role="radiogroup" aria-label="Thème" className="flex gap-2">
                {(["systeme", "clair", "sombre"] as const).map((k) => (
                  <ThemeCard key={k} kind={k} active={settings.theme === k} onClick={() => onChange({ theme: k })} />
                ))}
              </div>
            </Row>
            <Row title="Taille du texte">
              <Segmented label="Taille du texte" value={settings.text} onChange={(v) => onChange({ text: v })}
                options={[{ value: "normal", label: "Normale" }, { value: "grand", label: "Grande" }]} />
            </Row>
            <Row title="Animations" hint="Réduites : plus de pulsation ni de glissement.">
              <Segmented label="Animations" value={settings.motion} onChange={(v) => onChange({ motion: v })}
                options={[{ value: "normale", label: "Normales" }, { value: "reduite", label: "Réduites" }]} />
            </Row>
          </>
        );
      case "conversation":
        return (
          <>
            <Row title="Contexte par défaut" hint="L'emplacement que l'assistant considère pour le stock, au début de chaque conversation.">
              <select
                aria-label="Contexte par défaut"
                value={settings.context}
                onChange={(e) => onChange({ context: e.target.value as Settings["context"] })}
                className="h-9 rounded-[10px] border border-line-2 bg-field px-3 text-[13px] outline-none focus:shadow-focus"
              >
                <option value="auto">Selon mon rôle</option>
                <option value="boutique">Boutique</option>
                <option value="reserve">Réserve</option>
                <option value="societe">Toute la société</option>
              </select>
            </Row>
            <Row title="Entrée envoie le message" hint={settings.enterSends ? "Maj+Entrée pour aller à la ligne." : "Ctrl+Entrée pour envoyer, Entrée pour aller à la ligne."}>
              <Toggle label="Entrée envoie le message" checked={settings.enterSends} onChange={(v) => onChange({ enterSends: v })} />
            </Row>
            <Row title="Suites proposées" hint="Les actions suggérées sous chaque réponse, selon votre rôle.">
              <Toggle label="Suites proposées" checked={settings.suggestions} onChange={(v) => onChange({ suggestions: v })} />
            </Row>
            {!mobile && (
              <Row title="Panneau de contexte automatique" hint="Ouvrir la fiche de l'article ou de la commande dont parle la conversation.">
                <Toggle label="Panneau de contexte automatique" checked={settings.autoPanel} onChange={(v) => onChange({ autoPanel: v })} />
              </Row>
            )}
          </>
        );
      case "voix":
        return canSpeak ? (
          <>
            <Row title="Lire les réponses à voix haute" hint="Chaque réponse est lue dès qu'elle est terminée.">
              <Toggle label="Lire les réponses à voix haute" checked={settings.autoRead} onChange={(v) => onChange({ autoRead: v })} />
            </Row>
            <Row title="Voix">
              <select
                aria-label="Voix"
                value={settings.voice}
                onChange={(e) => onChange({ voice: e.target.value })}
                className="h-9 max-w-[220px] rounded-[10px] border border-line-2 bg-field px-3 text-[13px] outline-none focus:shadow-focus"
              >
                <option value="">Voix française par défaut</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </Row>
            <Row title="Vitesse">
              <Segmented label="Vitesse" value={String(settings.rate)} onChange={(v) => onChange({ rate: Number(v) })}
                options={[{ value: "0.85", label: "Lente" }, { value: "1", label: "Normale" }, { value: "1.2", label: "Rapide" }]} />
            </Row>
            <div className="pt-3">
              <button type="button" onClick={test} className="flex h-9 items-center gap-2 rounded-[10px] border border-line-btn px-3 text-[13px] text-ink-2 hover:bg-raised">
                <SpeakerHigh size={15} aria-hidden />
                Écouter un exemple
              </button>
            </div>
          </>
        ) : (
          <p className="py-4 text-[13px] text-muted">Ce navigateur ne sait pas lire à voix haute.</p>
        );
      case "compte":
        return (
          <>
            <div className="flex items-center gap-3 py-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-avatar text-[16px] font-medium text-ink-2" aria-hidden>
                {(profile.user.name || "?")[0].toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold">{profile.user.name}</div>
                <div className="truncate text-[12.5px] text-muted">
                  <span className="font-mono">{profile.user.login}</span> · {profile.user.role_label} · {profile.user.company || "DLEC"}
                </div>
              </div>
            </div>
            <Row title="Double authentification" hint={profile.security?.mfa
              ? "Votre compte demande un code à chaque connexion. Il se gère dans Axelor."
              : "Elle n'est pas activée sur ce compte. Activez-la dans Axelor, menu de votre profil."}>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium ${profile.security?.mfa ? "bg-green/15 text-ok" : "bg-orange/15 text-warn"}`}>
                <ShieldCheck size={14} aria-hidden />
                {profile.security?.mfa ? "Activée" : "Non activée"}
              </span>
            </Row>
            <Row title="Droits" hint="L'assistant agit avec votre compte Axelor : il ne voit et ne fait que ce que votre rôle permet.">
              <span className="text-[13px] text-ink-3">{profile.user.role_label}</span>
            </Row>
            {profile.axelor_url && (
              <Row title="Profil dans Axelor" hint="Mot de passe, double authentification, langue.">
                <a href={profile.axelor_url} target="_blank" rel="noopener noreferrer" className="flex h-9 items-center gap-1.5 rounded-[10px] border border-line-btn px-3 text-[13px] text-ink-2 hover:bg-raised">
                  Ouvrir Axelor <ArrowSquareOut size={13} aria-hidden />
                </a>
              </Row>
            )}
            <div className="pt-4">
              <button type="button" onClick={onLogout} className="flex h-9 items-center gap-2 rounded-[10px] px-1 text-[13.5px] font-medium text-err hover:underline">
                <SignOut size={16} aria-hidden />
                Se déconnecter
              </button>
            </div>
          </>
        );
      case "apropos":
        return (
          <>
            <div className="flex items-center gap-3 py-4">
              <Orb size={44} />
              <div>
                <div className="font-display text-[17px] font-semibold">Assistant DLEC</div>
                <div className="text-[12.5px] text-muted">Connecté à Axelor, données en direct</div>
              </div>
            </div>
            <Row title="Modèle de langage" hint="Le fournisseur de secours prend le relais si le principal est saturé.">
              <div className="flex flex-col items-start gap-1 sm:items-end">
                {providers.length === 0 && <span className="text-[13px] text-muted">Non configuré</span>}
                {providers.map((p, i) => (
                  <span key={p.name} className="text-[13px] text-ink-2">
                    {PROVIDER[p.name] || p.name} <span className="font-mono text-[11.5px] text-muted">{p.model}</span>
                    {i > 0 && <span className="ml-1.5 text-[11.5px] text-muted">secours</span>}
                  </span>
                ))}
              </div>
            </Row>
            <Row title="Vos données" hint="Les chiffres viennent d'Axelor à chaque question. Les conversations restent sur le serveur de DLEC, aucune clé n'arrive dans le navigateur." >
              <span />
            </Row>
          </>
        );
    }
  };

  const current = SECTIONS.find((s) => s.key === section);
  const nav = (
    <nav aria-label="Rubriques des paramètres" className={`flex flex-col gap-0.5 ${mobile ? "" : "w-[200px] shrink-0 border-r border-line p-2"}`}>
      {SECTIONS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => setSection(key)}
          aria-current={section === key ? "page" : undefined}
          className={`flex items-center gap-3 rounded-[10px] px-3 text-left ${mobile ? "h-12 text-[15px]" : "h-9 text-[13.5px]"} ${
            section === key ? "bg-raised font-medium text-ink" : "text-ink-2 hover:bg-raised"
          }`}
        >
          {mobile ? (
            <span className={`badge-icon ${TONES[key]} flex h-8 w-8 items-center justify-center rounded-[10px]`}>
              <Icon size={17} aria-hidden />
            </span>
          ) : (
            <Icon size={16} className="text-ink-3" aria-hidden />
          )}
          <span className="flex-1">{label}</span>
          {mobile && <CaretRight size={15} className="text-faint" aria-hidden />}
        </button>
      ))}
    </nav>
  );

  if (mobile) {
    return (
      <div role="dialog" aria-modal="true" aria-label="Paramètres" className="sheet-up fixed inset-0 z-50 flex flex-col bg-app">
        <header className="flex h-14 shrink-0 items-center gap-2 px-3">
          <button
            type="button"
            onClick={() => (section ? setSection(null) : onClose())}
            aria-label={section ? "Retour aux paramètres" : "Fermer les paramètres"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-card shadow-float"
          >
            {section ? <CaretLeft size={18} /> : <X size={18} />}
          </button>
          <h2 className="mx-auto pr-11 text-[17px] font-semibold">{current ? current.label : "Paramètres"}</h2>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
          <div className="card rounded-[20px] px-4">{section ? body(section) : <div className="py-2">{nav}</div>}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Paramètres" className="pop relative flex h-[min(620px,90vh)] w-[min(780px,100%)] flex-col overflow-hidden rounded-[18px] border border-line-2 bg-side shadow-float">
        <header className="flex h-14 shrink-0 items-center border-b border-line px-5">
          <h2 className="font-display text-[17px] font-semibold">Paramètres</h2>
          <button type="button" onClick={onClose} aria-label="Fermer les paramètres" className="ml-auto flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-3 hover:bg-raised">
            <X size={16} />
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          {nav}
          <div className="min-w-0 flex-1 overflow-y-auto px-6 py-2">{section && body(section)}</div>
        </div>
      </div>
    </div>
  );
}
