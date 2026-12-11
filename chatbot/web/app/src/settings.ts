/** Préférences de l'utilisateur, gardées dans le navigateur (localStorage). Rien de secret ici. */
import { useEffect, useState } from "react";

export type ThemePref = "systeme" | "clair" | "sombre";
export type Settings = {
  theme: ThemePref;
  text: "normal" | "grand";
  motion: "normale" | "reduite";
  context: "auto" | "boutique" | "reserve" | "societe"; // auto : Boutique pour un vendeur, sinon toute la société
  enterSends: boolean; // Entrée envoie (sinon Ctrl+Entrée)
  suggestions: boolean; // suites proposées sous les réponses
  autoPanel: boolean; // panneau de contexte ouvert de lui-même (ordinateur)
  autoRead: boolean; // lecture à voix haute de chaque réponse
  voice: string; // nom de la voix (vide : voix française par défaut)
  rate: number; // vitesse de lecture
};

const KEY = "dlec-settings";
const LEGACY_THEME = "dlec-theme"; // ancien réglage (et crochet des tests) : « dark » ou « light »

export const DEFAULTS: Settings = {
  theme: "systeme",
  text: "normal",
  motion: "normale",
  context: "auto",
  enterSends: true,
  suggestions: true,
  autoPanel: true,
  autoRead: false,
  voice: "",
  rate: 1,
};

export function loadSettings(): Settings {
  let s = { ...DEFAULTS };
  try {
    s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    const legacy = localStorage.getItem(LEGACY_THEME);
    if (legacy === "dark" || legacy === "light") s.theme = legacy === "dark" ? "sombre" : "clair";
  } catch {
    /* stockage indisponible : réglages par défaut */
  }
  return s;
}

export function resolvedTheme(pref: ThemePref): "dark" | "light" {
  if (pref === "sombre") return "dark";
  if (pref === "clair") return "light";
  // « système » : sombre sur ordinateur, clair sur téléphone (DESIGN.md)
  return window.matchMedia("(min-width: 768px)").matches ? "dark" : "light";
}

export function applySettings(s: Settings) {
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme(s.theme);
  root.dataset.text = s.text;
  root.dataset.motion = s.motion;
}

export function saveSettings(s: Settings) {
  applySettings(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    if (s.theme === "systeme") localStorage.removeItem(LEGACY_THEME);
    else localStorage.setItem(LEGACY_THEME, s.theme === "sombre" ? "dark" : "light");
  } catch {
    /* sans stockage, les réglages valent pour la page */
  }
}

export function useSettings() {
  const [settings, set] = useState<Settings>(loadSettings);
  useEffect(() => {
    saveSettings(settings);
    if (settings.theme !== "systeme") return;
    const m = window.matchMedia("(min-width: 768px)");
    const on = () => applySettings(settings);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [settings]);
  const update = (patch: Partial<Settings>) => set((s) => ({ ...s, ...patch }));
  return [settings, update] as const;
}

/** Lecture à voix haute selon les réglages (voix française choisie, vitesse). Renvoie false si le navigateur ne sait pas lire. */
export function speak(text: string, s: Pick<Settings, "voice" | "rate">, onEnd?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  u.rate = s.rate || 1;
  const v = s.voice ? window.speechSynthesis.getVoices().find((x) => x.name === s.voice) : undefined;
  if (v) u.voice = v;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
  return true;
}
