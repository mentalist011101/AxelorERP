// Reportings : « le point » de la période (GET /api/reporting), calculé sans le modèle, selon le rôle.
// Chaque constat de « L'essentiel » peut porter une action : outil Axelor (aperçu puis confirmation),
// relance WhatsApp préparée, comptage de la caisse, ou défilement vers un bloc.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowClockwise,
  ArrowLineDown,
  ArrowLineUp,
  ArrowUp,
  ArrowsLeftRight,
  Basket,
  CaretRight,
  ChartBar,
  CheckCircle,
  Coins,
  Copy,
  Export,
  LockSimple,
  Money,
  Package,
  Receipt,
  ShoppingCart,
  Sparkle,
  TrendUp,
  Users,
  Warning,
  WhatsappLogo,
  X,
  type Icon as PhIcon,
} from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { ActionResult, Facture, Periode, RepAction, RepTone, Report } from "../types";

export const PERIODES: { key: Periode; label: string; ask: string }[] = [
  { key: "jour", label: "Aujourd'hui", ask: "aujourd'hui" },
  { key: "semaine", label: "7 jours", ask: "ces 7 jours" },
  { key: "mois", label: "Mois", ask: "ce mois-ci" },
];

const ICONS: Record<string, PhIcon> = {
  chart: ChartBar, cart: ShoppingCart, basket: Basket, trend: TrendUp, coins: Coins, receipt: Receipt,
  out: ArrowLineUp, in: ArrowLineDown, swap: ArrowsLeftRight, warn: Warning, box: Package, cash: Money,
  users: Users, check: CheckCircle,
};
const TONE_CLASS: Record<RepTone, string> = {
  green: "tone-green", orange: "tone-orange", red: "tone-red", violet: "tone-violet", blue: "tone-blue",
};
const CHIP_TONE = { ok: "tone-green", wait: "tone-orange", alert: "tone-red" } as const;

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");
const plural = (n: number, w: string) => `${fmt(n)} ${w}${Math.abs(n) > 1 ? "s" : ""}`;

// ------------------------------------------------------------------ petits éléments
function Card({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id ? `rep-${id}` : undefined} className={`card scroll-mt-28 ${className}`}>
      {children}
    </section>
  );
}

function Head({ Icon, tone, title, meta, right }: { Icon: PhIcon; tone: RepTone; title: string; meta?: string; right?: React.ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center gap-2 border-b border-line px-3.5 py-2.5">
      <Icon size={17} className={`${TONE_CLASS[tone]} tone-text shrink-0`} aria-hidden />
      <h2 className="text-[14px] font-semibold">{title}</h2>
      {meta && <span className="truncate text-[12.5px] text-muted">· {meta}</span>}
      {right && <span className="ml-auto shrink-0">{right}</span>}
    </div>
  );
}

function Delta({ d }: { d?: number | null }) {
  if (d === null || d === undefined) return null;
  const up = d >= 0;
  return (
    <span className={`num rounded-[6px] px-1.5 py-0.5 text-[12px] font-semibold ${up ? "tone-green" : "tone-red"} tone-text`}
      style={{ background: "rgb(var(--tone) / 0.12)" }} aria-label={`${up ? "hausse" : "baisse"} de ${Math.abs(d).toFixed(0)} %`}>
      {up ? "▲" : "▼"} {Math.abs(d).toFixed(0)} %
    </span>
  );
}

function Spark({ values, tone }: { values: number[]; tone: RepTone }) {
  if (values.filter(Boolean).length < 2) return null;
  const w = 72, h = 22, m = Math.max(...values) || 1, st = w / (values.length - 1);
  const pts = values.map((v, i) => `${(i * st).toFixed(1)},${(h - 2 - (v / m) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} className={TONE_CLASS[tone]} aria-hidden>
      <polyline points={pts} fill="none" stroke="rgb(var(--tone))" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Chip({ tone, children }: { tone: "ok" | "wait" | "alert"; children: React.ReactNode }) {
  return (
    <span className={`${CHIP_TONE[tone]} tone-text inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full border px-2 text-[11.5px] font-medium`}
      style={{ borderColor: "rgb(var(--tone) / 0.35)", background: "rgb(var(--tone) / 0.08)" }}>
      {children}
    </span>
  );
}

function ActButton({ a, primary, onAct, small }: { a: RepAction; primary?: boolean; onAct: (a: RepAction, f?: Facture) => void; small?: boolean }) {
  return (
    <button type="button" onClick={() => onAct(a)}
      className={`${small ? "h-[30px] px-3 text-[12.5px]" : "h-8 px-3 text-[13px]"} shrink-0 whitespace-nowrap rounded-full font-medium ${primary ? "btn-accent" : "border border-line-2 text-ink hover:bg-raised"}`}>
      {a.label}
    </button>
  );
}

function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const inner = () => Math.floor(el.getBoundingClientRect().width - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight));
    const ro = new ResizeObserver(() => setW(inner()));
    ro.observe(el);
    setW(inner());
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// ------------------------------------------------------------------ blocs
function Essentiel({ r, onAct }: { r: Report; onAct: (a: RepAction) => void }) {
  return (
    <Card id="essentiel">
      <Head Icon={Sparkle} tone="violet" title="L'essentiel" meta={r.periode?.titre.toLowerCase()} />
      <ul>
        {(r.essentiel || []).map((e, i) => {
          const Icon = ICONS[e.icon] || Sparkle;
          return (
            <li key={i} className={`flex items-start gap-3 px-3.5 py-3 ${i ? "border-t border-line" : ""}`}>
              <span className={`${TONE_CLASS[e.tone]} badge-icon flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px]`}>
                <Icon size={18} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold leading-[1.3]">{e.titre}</p>
                <p className="mt-0.5 text-[12.5px] leading-[1.35] text-muted">{e.texte}</p>
                {e.action && <div className="mt-2"><ActButton a={e.action} primary={i === 0 && e.action.type === "outil"} onAct={onAct} small /></div>}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Kpis({ r }: { r: Report }) {
  return (
    <div className="grid grid-cols-2 gap-3 min-[1100px]:grid-cols-4">
      {(r.kpis || []).map((k) => {
        const Icon = ICONS[k.icon] || ChartBar;
        return (
          <div key={k.key} className="card px-3.5 pb-2.5 pt-3" data-kpi={k.key}>
            <div className="flex items-center gap-1.5 text-[12.5px] text-ink-3">
              <Icon size={15} className={`${TONE_CLASS[k.tone]} tone-text`} aria-hidden />
              <span className="truncate">{k.label}</span>
            </div>
            <div className="num mt-1.5 text-[22px] font-semibold tracking-[-0.01em]">
              {fmt(k.value)}
              {k.unit && <small className="ml-1 text-[12px] font-medium text-muted">{k.unit}</small>}
            </div>
            <div className="mt-1 flex min-h-[22px] items-center justify-between gap-1.5">
              <span className="flex items-center gap-1.5">
                <Delta d={k.delta} />
                {k.note && <span className="rounded-[6px] bg-chip px-1.5 py-0.5 text-[12px] text-muted">{k.note}</span>}
              </span>
              {k.spark ? <Spark values={k.spark} tone={k.tone} /> : k.restreint ? (
                <span className="flex items-center gap-1 text-[11.5px] text-faint"><LockSimple size={12} aria-hidden />gérant</span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Serie({ r }: { r: Report }) {
  const s = r.serie!;
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = 190, pt = 16, pb = 24;
  const n = s.cur.length;
  const m = Math.max(1, ...s.cur, ...s.prev) * 1.1;
  const cw = W / Math.max(1, n), bw = Math.min(28, cw * 0.56);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / m);
  const every = n > 16 ? 2 : 1;
  return (
    <Card id="serie">
      <Head Icon={ChartBar} tone="blue" title={s.titre} />
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 px-3.5 pt-2.5 text-[12px] text-muted">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[3px] bg-[var(--accent)]" />{r.periode?.titre}</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[3px] bg-gauge" />Période d'avant</span>
        <span className="ml-auto">en FCFA TTC</span>
      </div>
      <div ref={ref} className="px-2.5 pt-1">
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label={`${s.titre} : ${s.info}`}>
            {[1, 2, 3].map((t) => (
              <line key={t} x1={0} x2={W} y1={pt + ((H - pt - pb) * t) / 4} y2={pt + ((H - pt - pb) * t) / 4} stroke="var(--line)" />
            ))}
            {s.cur.map((v, i) => {
              const x = i * cw + (cw - bw) / 2;
              const best = i === s.meilleur && v > 0;
              return (
                <g key={i}>
                  <rect x={x - 3} y={y(s.prev[i] || 0)} width={bw + 6} height={Math.max(0, H - pb - y(s.prev[i] || 0))} rx={5} fill="var(--gauge)" />
                  <rect x={x} y={y(v)} width={bw} height={Math.max(0, H - pb - y(v))} rx={4}
                    fill={best ? "var(--accent)" : "rgb(var(--c-violet) / 0.55)"}>
                    <title>{`${s.labels[i]} : ${fmt(v)} FCFA (avant : ${fmt(s.prev[i] || 0)})`}</title>
                  </rect>
                  {best && (
                    <text x={x + bw / 2} y={y(v) - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
                      {v >= 10000 ? `${fmt(v / 1000)} k` : fmt(v)}
                    </text>
                  )}
                  {i % every === 0 && (
                    <text x={x + bw / 2} y={H - 7} textAnchor="middle" fontSize="11" fill="var(--muted)">{s.labels[i]}</text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <p className="flex items-center gap-1.5 px-3.5 pb-3 text-[12.5px] text-ink-2">
        <TrendUp size={13} className="tone-green tone-text" aria-hidden />
        {s.info}
      </p>
    </Card>
  );
}

const MODE_TONE = (mode: string): RepTone => (/esp/i.test(mode) ? "green" : /mtn/i.test(mode) ? "orange" : /orange/i.test(mode) ? "blue" : "violet");

function Encaissements({ r }: { r: Report }) {
  const e = r.encaissements!;
  return (
    <Card id="encaissements">
      <Head Icon={Coins} tone="green" title="Encaissements" meta={`${fmt(e.total)} FCFA`} />
      {e.modes.length ? (
        <>
          <div className="mx-3.5 mb-1 mt-3.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[6px]" aria-hidden>
            {e.modes.map((m) => <span key={m.mode} className={TONE_CLASS[MODE_TONE(m.mode)]} style={{ flex: m.montant, background: "rgb(var(--tone))" }} />)}
          </div>
          <ul>
            {e.modes.map((m, i) => (
              <li key={m.mode} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
                <span className={`${TONE_CLASS[MODE_TONE(m.mode)]} h-2.5 w-2.5 rounded-[3px]`} style={{ background: "rgb(var(--tone))" }} aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-2">{m.mode}</span>
                <span className="num text-[12px] text-muted">{e.total ? Math.round((m.montant / e.total) * 100) : 0} %</span>
                <span className="num min-w-[84px] text-right text-[14px] font-semibold">{fmt(m.montant)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Aucun encaissement sur la période.</p>
      )}
      {e.decaisse > 0 && (
        <p className="border-t border-line px-3.5 py-2.5 text-[12.5px] text-muted">Payé aux fournisseurs : <b className="num font-semibold text-ink-2">{fmt(e.decaisse)} FCFA</b></p>
      )}
      {e.caisse && (
        <div className="mx-3.5 mb-3.5 mt-1.5 flex items-center gap-3 rounded-[12px] border border-dashed border-line-2 p-3">
          <Money size={22} className="tone-green tone-text shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] text-muted">Espèces attendues dans la caisse</p>
            <p className="num text-[20px] font-semibold">{fmt(e.caisse.attendu)} <small className="text-[12px] font-medium text-muted">FCFA</small></p>
            <p className="text-[12px] text-muted">{e.caisse.paye_especes ? `${fmt(e.caisse.encaisse_especes)} encaissés − ${fmt(e.caisse.paye_especes)} payés aux fournisseurs` : "Aucun paiement fournisseur en espèces aujourd'hui"}</p>
          </div>
        </div>
      )}
    </Card>
  );
}

function Factures({ r, onRelance }: { r: Report; onRelance: (f: Facture) => void }) {
  const f = r.factures!;
  return (
    <Card id="factures">
      <Head Icon={Receipt} tone="orange" title="À encaisser" meta={`${fmt(f.total)} FCFA`} right={<span className="text-[12.5px] text-muted">{plural(f.nombre, "facture")}</span>} />
      {f.nombre > 0 && <div className="grid grid-cols-3 gap-2 px-3.5 pb-1 pt-3">
        {f.tranches.map((t) => (
          <div key={t.label} className={`${CHIP_TONE[t.tone]} rounded-[10px] px-2.5 py-2`} style={{ background: "rgb(var(--tone) / 0.08)" }}>
            <p className="tone-text text-[11.5px] font-semibold">{t.label}</p>
            <p className="num mt-0.5 text-[15px] font-semibold">{fmt(t.montant)}</p>
            <p className="text-[11.5px] text-muted">{plural(t.nombre, "facture")}</p>
          </div>
        ))}
      </div>}
      {f.lignes.length ? (
        <ul className="pt-1">
          {f.lignes.map((l, i) => (
            <li key={l.facture || i} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{l.client}</p>
                <p className="truncate text-[12px] text-muted">
                  {l.facture} · {l.retard ? `${l.retard} j de retard` : l.echeance ? `échéance le ${new Date(l.echeance).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : "à échéance"}
                </p>
              </div>
              <span className="num text-[13.5px] font-semibold">{fmt(l.reste)}</span>
              {l.action && <ActButton a={l.action} onAct={() => onRelance(l)} small />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Aucune facture à encaisser : tout est réglé.</p>
      )}
    </Card>
  );
}

function Top({ r }: { r: Report }) {
  const t = r.top || [];
  const max = Math.max(1, ...t.map((x) => x.ca_ht));
  return (
    <Card id="top">
      <Head Icon={TrendUp} tone="violet" title="Meilleures ventes" meta="CA HT" />
      {t.length ? (
        <ol>
          {t.map((a, i) => (
            <li key={a.code} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
              <span className="w-5 text-center font-display text-[13px] text-faint">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{a.nom}</p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gauge">
                  <span className="block h-full rounded-full bg-violet" style={{ width: `${(a.ca_ht / max) * 100}%` }} />
                </div>
              </div>
              <div className="text-right">
                <p className="num text-[13.5px] font-semibold">{fmt(a.ca_ht)}</p>
                <p className="num text-[12px] text-muted">{plural(a.qte, "pièce")}</p>
              </div>
              {a.boutique !== null && a.boutique !== undefined && (
                <Chip tone={a.boutique <= 0 ? "alert" : a.boutique <= 2 ? "wait" : "ok"}>{fmt(a.boutique)} en boutique</Chip>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Aucune vente sur la période.</p>
      )}
    </Card>
  );
}

function Stock({ r, onAct }: { r: Report; onAct: (a: RepAction) => void }) {
  const s = r.stock || [];
  return (
    <Card id="stock">
      <Head Icon={Package} tone="orange" title="Stock à surveiller" meta={plural(r.stock_total || 0, "article")} />
      {s.length ? (
        <ul>
          {s.map((a, i) => (
            <li key={a.code} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{a.nom} <span className="text-[12px] font-normal text-faint">{a.code}</span></p>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-muted">
                  <span className="whitespace-nowrap">Boutique <b className="num font-semibold text-ink-2">{fmt(a.boutique)}</b></span>
                  <span aria-hidden>·</span>
                  <span className="whitespace-nowrap">Réserve <b className="num font-semibold text-ink-2">{fmt(a.reserve)}</b></span>
                  <Chip tone={a.tone}>{a.statut}</Chip>
                </div>
              </div>
              {a.action && <ActButton a={a.action} onAct={onAct} small />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Rien à signaler : pas de rupture ni de stock faible.</p>
      )}
    </Card>
  );
}

function Vendeurs({ r }: { r: Report }) {
  const v = r.vendeurs || [];
  const max = Math.max(1, ...v.map((x) => x.montant));
  return (
    <Card id="vendeurs">
      <Head Icon={Users} tone="blue" title="Par vendeur" meta="TTC" />
      {v.length ? (
        <ol>
          {v.map((s, i) => (
            <li key={s.nom} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
              <span className="w-5 text-center font-display text-[13px] text-faint">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{s.nom}</p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gauge">
                  <span className="block h-full rounded-full bg-blue" style={{ width: `${(s.montant / max) * 100}%` }} />
                </div>
              </div>
              <div className="text-right">
                <p className="num text-[13.5px] font-semibold">{fmt(s.montant)}</p>
                <p className="num text-[12px] text-muted">{plural(s.commandes, "commande")}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Aucune vente sur la période.</p>
      )}
    </Card>
  );
}

function Mouvements({ r }: { r: Report }) {
  const m = r.mouvements!;
  const look = (t: string): [PhIcon, RepTone, string] =>
    t === "sortie" ? [ArrowLineUp, "violet", "−"] : t === "entrée" ? [ArrowLineDown, "green", "+"] : [ArrowsLeftRight, "orange", ""];
  return (
    <Card id="mouvements">
      <Head Icon={ArrowsLeftRight} tone="violet" title="Mouvements" meta={plural(m.nombre, "ligne")} />
      {m.lignes.length ? (
        <ul>
          {m.lignes.map((l, i) => {
            const [Icon, tone, sign] = look(l.type);
            return (
              <li key={`${l.document}-${i}`} className={`flex items-center gap-2.5 px-3.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
                <Icon size={16} className={`${TONE_CLASS[tone]} tone-text shrink-0`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] text-ink-2">{l.article}</p>
                  <p className="truncate text-[12px] text-muted">{l.document} · {l.tiers || `${l.de || "?"} → ${l.vers || "?"}`}</p>
                </div>
                <span className="num text-[14px] font-semibold">{sign}{fmt(l.quantite)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-3.5 py-3 text-[13px] text-muted">Aucun mouvement sur la période.</p>
      )}
    </Card>
  );
}

// ------------------------------------------------------------------ feuilles (actions)
function Sheet({ title, onClose, children, mobile }: { title: string; onClose: () => void; children: React.ReactNode; mobile: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className={`fixed inset-0 z-50 flex ${mobile ? "items-end" : "items-center"} justify-center bg-scrim`} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`${mobile ? "sheet-up w-full rounded-t-[20px] pb-[max(18px,env(safe-area-inset-bottom))]" : "pop w-[440px] rounded-[16px]"} max-h-[88vh] overflow-y-auto bg-card p-4 shadow-float`}>
        <div className="mb-2 flex items-center gap-2">
          <h2 className="flex-1 text-[16px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-3 hover:bg-raised">
            <X size={18} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const SHEET_BTN = "flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] text-[14px] font-semibold";

/** Aperçu puis confirmation d'un outil Axelor (transfert, commande fournisseur). */
function ToolSheet({ a, mobile, onClose, onDone }: { a: Extract<RepAction, { type: "outil" }>; mobile: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const [args, setArgs] = useState(a.args);
  const [res, setRes] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(true);
  const [fail, setFail] = useState<string | null>(null);
  const doneRef = useRef(onDone); // stable : sinon l'aperçu serait redemandé à chaque rendu du parent
  doneRef.current = onDone;

  const run = useCallback(async (next: Record<string, string | number>, confirmer: boolean) => {
    setPending(true);
    setFail(null);
    try {
      const r = await api.action(a.tool, next, confirmer);
      setRes(r);
      if (r.fait) doneRef.current(doneText(a.tool, r));
    } catch (err) {
      setFail(err instanceof ApiError ? err.message : "Le serveur ne répond pas.");
    } finally {
      setPending(false);
    }
  }, [a.tool]);

  useEffect(() => { run(a.args, false); }, [a, run]);

  const title = a.tool === "transferer_stock" ? "Transférer du stock" : "Commander au fournisseur";
  return (
    <Sheet title={title} onClose={onClose} mobile={mobile}>
      {pending && !res && <p className="py-6 text-center text-[13.5px] text-muted">Préparation de l'aperçu dans Axelor…</p>}
      {fail && <p role="alert" className="py-2 text-[13.5px] text-err">{fail}</p>}
      {res?.erreur && (
        <div role="alert" className="rounded-[12px] bg-surface p-3">
          <p className="text-[14px] font-semibold">{res.erreur.titre}</p>
          <p className="mt-1 text-[13.5px] text-ink-2">{res.erreur.texte}</p>
          {res.erreur.conseil && <p className="mt-1 text-[12.5px] text-muted">{res.erreur.conseil}</p>}
        </div>
      )}
      {res?.precision_demandee && (
        <div>
          <p className="text-[14px] text-ink-2">{res.precision_demandee}</p>
          <div className="mt-3 flex flex-col gap-2">
            {(res.choix || []).map((c) => (
              <button key={c} type="button" disabled={pending}
                onClick={() => { const next = { ...args, [res.parametre || "fournisseur"]: c }; setArgs(next); setRes(null); run(next, false); }}
                className="flex h-11 items-center justify-between rounded-[12px] border border-line-2 px-3.5 text-left text-[14px] hover:bg-raised">
                {c}
                <CaretRight size={15} className="text-faint" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}
      {res?.a_confirmer && (
        <div>
          <p className="text-[15px] font-semibold leading-[1.35]">{res.resume}</p>
          <ul className="mt-2.5 flex flex-col gap-1.5 rounded-[12px] bg-surface p-3 text-[13.5px] text-ink-2">
            {(res.details || []).map((d) => <li key={d}>{d}</li>)}
          </ul>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={onClose} className={`${SHEET_BTN} border border-line-2 text-ink`}>Annuler</button>
            <button type="button" disabled={pending} onClick={() => run(args, true)} className={`${SHEET_BTN} btn-accent disabled:opacity-60`}>
              {pending ? "En cours…" : a.tool === "transferer_stock" ? "Transférer" : "Commander"}
            </button>
          </div>
        </div>
      )}
      {res?.fait && (
        <div className="flex flex-col items-center gap-2 py-3 text-center">
          <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
          <p className="text-[15px] font-semibold">{doneText(a.tool, res)}</p>
          {typeof res.suite === "string" && <p className="text-[13px] text-muted">{res.suite}</p>}
          <button type="button" onClick={onClose} className={`${SHEET_BTN} mt-2 w-full border border-line-2`}>Fermer</button>
        </div>
      )}
    </Sheet>
  );
}

function doneText(tool: string, r: ActionResult) {
  if (tool === "transferer_stock") return `Transfert ${r.transfert || ""} réalisé : ${r.quantite} × ${String(r.article || "").split(" – ")[1] || r.article} en ${r.vers}.`;
  return `Commande fournisseur ${r.commande_fournisseur || ""} demandée chez ${r.fournisseur}.`;
}

/** Numéro au format international pour wa.me (Cameroun par défaut : 9 chiffres commençant par 6 ou 2). */
function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "").replace(/^00/, "");
  return d.length === 9 ? `237${d}` : d;
}

function ShareButtons({ text, phone }: { text: string; phone?: string }) {
  const [copied, setCopied] = useState(false);
  const wa = `https://wa.me/${phone ? waNumber(phone) : ""}?text=${encodeURIComponent(text)}`;
  return (
    <div className="mt-3 flex gap-2">
      <button type="button" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true))}
        className={`${SHEET_BTN} border border-line-2 text-ink`}>
        <Copy size={17} aria-hidden />
        {copied ? "Copié" : "Copier"}
      </button>
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${SHEET_BTN} bg-[#25d366] text-[#06260f]`}>
        <WhatsappLogo size={18} weight="fill" aria-hidden />
        WhatsApp
      </a>
    </div>
  );
}

function RelanceSheet({ f, mobile, onClose }: { f: Facture; mobile: boolean; onClose: () => void }) {
  const when = f.echeance ? new Date(f.echeance).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : null;
  const [text, setText] = useState(
    `Bonjour ${f.client}, sauf erreur de notre part, la facture ${f.facture} reste à régler : ${fmt(f.reste)} FCFA` +
      (when ? `${f.retard ? `, échue le ${when}` : `, à échéance le ${when}`}` : "") +
      ". Vous pouvez la régler à la boutique, en espèces, par MTN MoMo ou Orange Money. Merci, DLEC.",
  );
  return (
    <Sheet title={`Relancer ${f.client}`} onClose={onClose} mobile={mobile}>
      <p className="text-[12.5px] text-muted">Message préparé, à envoyer depuis votre téléphone{f.telephone ? ` au ${f.telephone}` : ""}. Rien n'est envoyé sans vous.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} aria-label="Message de relance"
        className="mt-2.5 w-full resize-none rounded-[12px] border border-line-2 bg-field p-3 text-[14px] leading-[1.5] outline-none focus:shadow-focus" />
      <ShareButtons text={text} phone={f.telephone || undefined} />
    </Sheet>
  );
}

function ClotureSheet({ r, mobile, onClose }: { r: Report; mobile: boolean; onClose: () => void }) {
  const c = r.encaissements!.caisse!;
  const [counted, setCounted] = useState("");
  const n = Number(counted.replace(/\s/g, "").replace(",", "."));
  const ok = counted.trim() !== "" && Number.isFinite(n);
  const ecart = ok ? n - c.attendu : 0;
  const day = new Date(r.periode!.fin).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const text =
    `*Clôture de caisse DLEC · ${day}*\n` +
    c.par_mode.map((m) => `${m.mode} : ${fmt(m.montant)} FCFA`).join("\n") +
    `\nPayé aux fournisseurs en espèces : ${fmt(c.paye_especes)} FCFA\nEspèces attendues : ${fmt(c.attendu)} FCFA` +
    (ok ? `\nEspèces comptées : ${fmt(n)} FCFA\nÉcart : ${ecart > 0 ? "+" : ""}${fmt(ecart)} FCFA` : "");
  return (
    <Sheet title="Clôturer la caisse" onClose={onClose} mobile={mobile}>
      <ul className="flex flex-col gap-1.5 rounded-[12px] bg-surface p-3 text-[13.5px]">
        {c.par_mode.map((m) => (
          <li key={m.mode} className="flex justify-between"><span className="text-ink-2">{m.mode}</span><span className="num font-semibold">{fmt(m.montant)}</span></li>
        ))}
        <li className="flex justify-between"><span className="text-ink-2">Payé aux fournisseurs (espèces)</span><span className="num font-semibold">{c.paye_especes ? `−${fmt(c.paye_especes)}` : "0"}</span></li>
        <li className="mt-1 flex justify-between border-t border-line pt-1.5"><span className="font-semibold">Espèces attendues</span><span className="num font-semibold">{fmt(c.attendu)} FCFA</span></li>
      </ul>
      <label className="mt-3 flex flex-col gap-1.5 text-[12.5px] text-ink-3">
        Espèces comptées dans la caisse
        <input inputMode="numeric" autoFocus value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="ex. 389 500"
          className="num h-11 rounded-[12px] border border-line-2 bg-field px-3 text-[16px] text-ink outline-none focus:shadow-focus" />
      </label>
      {ok && (
        <p role="status" className={`mt-2 text-[14px] font-semibold ${ecart === 0 ? "text-ok" : "text-warn"}`}>
          {ecart === 0 ? "La caisse est juste." : `Écart de ${ecart > 0 ? "+" : ""}${fmt(ecart)} FCFA ${ecart > 0 ? "(excédent)" : "(manquant)"}.`}
        </p>
      )}
      <p className="mt-2 text-[12px] text-muted">Le comptage n'est pas enregistré dans Axelor : partagez-le au gérant.</p>
      <ShareButtons text={text} />
    </Sheet>
  );
}

function shareText(r: Report) {
  const lines = [`*Point DLEC · ${r.periode?.titre}*`, r.periode?.sous_titre.split(" · ")[0] || ""];
  for (const k of r.kpis || []) {
    if (k.restreint) continue; // la marge ne part jamais dans un message
    lines.push(`${k.label} : ${fmt(k.value)}${k.unit ? ` ${k.unit}` : ""}${k.delta !== null && k.delta !== undefined ? ` (${k.delta >= 0 ? "+" : ""}${k.delta.toFixed(0)} %)` : ""}`);
  }
  if (r.encaissements?.modes.length) lines.push(`Encaissé : ${r.encaissements.modes.map((m) => `${m.mode} ${fmt(m.montant)}`).join(" · ")}`);
  if (r.factures?.nombre) lines.push(`À encaisser : ${fmt(r.factures.total)} FCFA (${plural(r.factures.nombre, "facture")})`);
  const watch = (r.stock || []).filter((s) => s.statut !== "Stock faible").slice(0, 3);
  if (watch.length) lines.push(`À surveiller : ${watch.map((s) => `${s.nom} (${s.statut.toLowerCase()})`).join(" ; ")}`);
  return lines.filter(Boolean).join("\n");
}

// ------------------------------------------------------------------ écran
type Open = { kind: "outil"; a: Extract<RepAction, { type: "outil" }> } | { kind: "relance"; f: Facture } | { kind: "cloture" } | { kind: "partage" };

export function Reporting({ periode, onPeriode, mobile, onAsk }: {
  periode: Periode;
  onPeriode: (p: Periode) => void;
  mobile: boolean;
  onAsk: (text: string) => void;
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Open | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const dirty = useRef(false);

  const load = useCallback((p: Periode, fresh = false) => {
    setLoading(true);
    setError(null);
    api.reporting(p, fresh)
      .then(setReport)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Le serveur ne répond pas."))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => load(periode), [periode, load]);

  const onAct = (a: RepAction) => {
    if (a.type === "outil") setOpen({ kind: "outil", a });
    else if (a.type === "cloture") setOpen({ kind: "cloture" });
    else if (a.type === "voir") document.getElementById(`rep-${a.bloc}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const close = () => {
    setOpen(null);
    if (dirty.current) {
      dirty.current = false;
      load(periode, true);
    }
  };
  const ask = (e: FormEvent) => {
    e.preventDefault();
    const t = question.trim();
    if (t) onAsk(t);
  };

  const r = report;
  const has = (b: string) => Boolean(r?.blocs.includes(b));
  const per = PERIODES.find((p) => p.key === periode)!;
  const seg = (
    <div role="radiogroup" aria-label="Période" className="flex gap-0.5 rounded-[12px] bg-seg p-[3px]">
      {PERIODES.map((p) => (
        <button key={p.key} type="button" role="radio" aria-checked={p.key === periode} onClick={() => onPeriode(p.key)}
          className={`h-[34px] flex-1 whitespace-nowrap rounded-[9px] px-3 text-[13.5px] font-medium ${p.key === periode ? "bg-seg-on text-ink shadow-soft" : "text-ink-3 hover:text-ink-2"}`}>
          {p.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={`mx-auto w-full max-w-[1080px] ${mobile ? "px-4" : "px-6"} pb-6`}>
          <div className={`sticky top-0 z-10 ${mobile ? "bg-app" : "bg-bg"} pb-3 pt-3`}>
            <div className="flex items-center gap-2">
              <div className={mobile ? "flex-1" : "w-[360px]"}>{seg}</div>
              {!mobile && <span className="ml-1 truncate text-[12.5px] text-muted">{r?.periode?.sous_titre}</span>}
              <div className="ml-auto flex items-center gap-1">
                <button type="button" onClick={() => load(periode, true)} aria-label="Actualiser" title="Actualiser"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-3 hover:bg-raised hover:text-ink-2">
                  <ArrowClockwise size={17} className={loading ? "animate-spin" : ""} aria-hidden />
                </button>
                {r && !r.indisponible && (
                  <button type="button" onClick={() => setOpen({ kind: "partage" })} aria-label="Partager le point"
                    className={mobile ? "flex h-9 w-9 items-center justify-center rounded-full text-ink-2 hover:bg-raised" : "flex h-9 items-center gap-2 rounded-full border border-line-2 px-3.5 text-[13px] font-medium hover:bg-raised"}>
                    <Export size={17} aria-hidden />
                    {!mobile && "Partager le point"}
                  </button>
                )}
              </div>
            </div>
            {mobile && r?.periode && <p className="mt-2.5 px-0.5 text-[12.5px] text-muted">{r.periode.sous_titre}</p>}
          </div>

          {error && <p role="alert" className="py-6 text-[13.5px] text-err">{error}</p>}
          {!r && !error && <p className="py-10 text-center text-[13.5px] text-muted">Lecture des chiffres dans Axelor…</p>}
          {r?.indisponible && <p className="py-10 text-center text-[13.5px] text-muted">{r.indisponible}</p>}
          {r && !r.indisponible && (
            <div className={`flex flex-col gap-3 min-[1100px]:grid min-[1100px]:grid-cols-12 min-[1100px]:items-start min-[1100px]:gap-4 ${loading ? "opacity-60" : ""}`}>
              {has("kpis") && <div className="order-2 min-[1100px]:order-first min-[1100px]:col-span-12"><Kpis r={r} /></div>}
              {has("essentiel") && (
                <div className={`order-1 min-[1100px]:order-1 ${has("serie") ? "min-[1100px]:col-span-4" : "min-[1100px]:col-span-12"}`}>
                  <Essentiel r={r} onAct={onAct} />
                </div>
              )}
              {has("serie") && r.serie && <div className="order-3 min-[1100px]:order-1 min-[1100px]:col-span-8"><Serie r={r} /></div>}
              {has("encaissements") && r.encaissements && <div className="order-4 min-[1100px]:col-span-6"><Encaissements r={r} /></div>}
              {has("factures") && r.factures && <div className="order-5 min-[1100px]:col-span-6"><Factures r={r} onRelance={(f) => setOpen({ kind: "relance", f })} /></div>}
              {has("top") && r.top && <div className="order-6 min-[1100px]:col-span-6"><Top r={r} /></div>}
              {has("stock") && r.stock && <div className="order-7 min-[1100px]:col-span-6"><Stock r={r} onAct={onAct} /></div>}
              {has("vendeurs") && r.vendeurs && <div className="order-8 min-[1100px]:col-span-6"><Vendeurs r={r} /></div>}
              {has("mouvements") && r.mouvements && <div className="order-8 min-[1100px]:col-span-6"><Mouvements r={r} /></div>}
            </div>
          )}
        </div>
      </div>

      <form onSubmit={ask} className={`mx-auto w-full max-w-[720px] shrink-0 px-4 pt-2 ${mobile ? "pb-[max(14px,env(safe-area-inset-bottom))]" : "pb-4"}`}>
        <div className="flex h-[52px] items-center gap-1.5 rounded-[26px] border border-line-2 bg-pill p-1.5 pl-4 shadow-card">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label="Question sur ces chiffres"
            placeholder={`Une question sur ${per.ask} ?`}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint" />
          <button type="submit" disabled={!question.trim()} aria-label="Envoyer" className="send-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-100">
            <ArrowUp size={18} weight="bold" aria-hidden />
          </button>
        </div>
      </form>

      {toast && (
        <div role="status" className="pop fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-btn px-4 py-2 text-[13px] font-medium text-btn-ink shadow-float">
          {toast}
        </div>
      )}
      {open?.kind === "outil" && (
        <ToolSheet a={open.a} mobile={mobile} onClose={close}
          onDone={(msg) => { dirty.current = true; setToast(msg); setTimeout(() => setToast(null), 4000); }} />
      )}
      {open?.kind === "relance" && <RelanceSheet f={open.f} mobile={mobile} onClose={close} />}
      {open?.kind === "cloture" && r?.encaissements?.caisse && <ClotureSheet r={r} mobile={mobile} onClose={close} />}
      {open?.kind === "partage" && r && (
        <Sheet title="Partager le point" onClose={close} mobile={mobile}>
          <p className="text-[12.5px] text-muted">Texte simple, lisible dans WhatsApp. La marge n'est jamais incluse.</p>
          <pre className="mt-2.5 whitespace-pre-wrap rounded-[12px] bg-surface p-3 font-sans text-[13.5px] leading-[1.5] text-ink-2">{shareText(r)}</pre>
          <ShareButtons text={shareText(r)} />
        </Sheet>
      )}
    </div>
  );
}
