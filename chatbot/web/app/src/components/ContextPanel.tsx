import { useEffect, useState } from "react";
import { ArrowUpRight, Package, Receipt, X } from "@phosphor-icons/react";
import { api, ApiError } from "../api";
import type { Action, ArticleCtx, ContextData, Move, OrderCtx, Ref } from "../types";
import { Steps } from "./cards/Cards";

type Props = {
  target: NonNullable<Ref>;
  axelorUrl?: string | null;
  live: boolean;
  onAct: (a: Action) => void;
  onClose: () => void;
  sheet?: boolean; // téléphone : feuille qui monte du bas
  refresh?: number; // change après chaque réponse : la fiche est relue (une action a pu la modifier)
};

function Tiles({ items }: { items: { label: string; value: React.ReactNode; warn?: boolean; text?: boolean }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((t) => (
        <div key={t.label} className={`card ${t.warn ? "tone-orange" : "tone-violet"} !rounded-[12px] px-3 py-2.5`}>
          <div className="truncate text-[12px] font-bold text-ink-3">{t.label}</div>
          <div className={`mt-1 truncate ${t.text ? "text-[14px] font-semibold" : "num stroke-value font-display text-xl font-bold"} ${t.warn ? "text-warn" : "text-ink"}`}>{t.value}</div>
        </div>
      ))}
    </div>
  );
}

function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-0.5 rounded-[7px] bg-seg p-0.5">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={t === value}
          onClick={() => onChange(t)}
          className={`h-[26px] flex-1 rounded-[5px] text-[12px] transition-colors duration-150 ease-out ${
            t === value ? "bg-seg-on text-ink shadow-soft" : "text-ink-3 hover:text-ink-2"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <div className="mb-1.5 text-[11.5px] text-muted">{children}</div>;

/** « DLEC - Inventaire » → « Inventaire » (le préfixe de société n'apporte rien ici) */
const short = (loc?: string) => (loc || "?").replace(/^[^-]{2,12} - /, "");

function MoveRow({ m, date = false }: { m: Move; date?: boolean }) {
  const sign = m.type === "entrée" ? "+" : m.type === "sortie" ? "−" : "";
  return (
    <div className="grid grid-cols-[76px_minmax(0,1fr)_40px] gap-2 border-b border-line-soft py-[7px] text-[12.5px] last:border-0">
      <span className="truncate font-mono text-[11.5px] text-ink-3">{m.document}</span>
      <span className="truncate text-ink-3">
        {date && m.date ? `${m.date.slice(8, 10)}/${m.date.slice(5, 7)} · ` : ""}
        {short(m.from)} → {short(m.to)}
      </span>
      <span className={`num text-right ${m.type === "entrée" ? "text-ok" : "text-ink"}`}>
        {sign}
        {m.qty}
      </span>
    </div>
  );
}

function ArticleView({ d }: { d: ArticleCtx }) {
  const [tab, setTab] = useState<"Aperçu" | "Mouvements" | "Ventes">("Aperçu");
  const price = (d.price || "").replace(" FCFA", "");
  return (
    <>
      <Tabs tabs={["Aperçu", "Mouvements", "Ventes"] as const} value={tab} onChange={setTab} />
      {tab === "Aperçu" && (
        <>
          <Tiles
            items={[
              { label: "Prix de vente HT", value: price || "–" },
              { label: "Vendus · 7 jours", value: d.sold7.qty },
              { label: "En stock", value: d.stock, warn: d.low },
              { label: "À livrer", value: d.reserved },
            ]}
          />
          {d.locations.length > 0 && (
            <div>
              <Label>Par emplacement</Label>
              {d.locations.map((l) => (
                <div key={l.location} className="flex justify-between border-b border-line-soft py-[7px] text-[12.5px] last:border-0">
                  <span className="text-ink-3">{l.location}</span>
                  <span className={`num ${l.qty <= 5 ? "text-warn" : ""}`}>{l.qty}</span>
                </div>
              ))}
            </div>
          )}
          {d.moves.length > 0 && (
            <div>
              <Label>Derniers mouvements</Label>
              {d.moves.slice(0, 3).map((m, i) => (
                <MoveRow key={i} m={m} />
              ))}
            </div>
          )}
        </>
      )}
      {tab === "Mouvements" &&
        (d.moves.length ? (
          <div>
            <Label>60 derniers jours</Label>
            {d.moves.map((m, i) => (
              <MoveRow key={i} m={m} date />
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-muted">Aucun mouvement visible pour votre rôle.</p>
        ))}
      {tab === "Ventes" && (
        <Tiles
          items={[
            { label: "Vendus · 7 jours", value: d.sold7.qty },
            { label: "CA HT · 7 jours", value: (d.sold7.amount || "–").replace(" FCFA", "") },
            { label: "Vendus · 30 jours", value: d.sold30.qty },
            { label: "CA HT · 30 jours", value: (d.sold30.amount || "–").replace(" FCFA", "") },
          ]}
        />
      )}
    </>
  );
}

function OrderView({ d }: { d: OrderCtx }) {
  const [tab, setTab] = useState<"Aperçu" | "Lignes" | "Paiements">("Aperçu");
  return (
    <>
      <Tabs tabs={["Aperçu", "Lignes", "Paiements"] as const} value={tab} onChange={setTab} />
      {tab === "Aperçu" && (
        <>
          <Tiles
            items={[
              { label: "Total TTC", value: (d.total_ttc || "–").replace(" FCFA", "") },
              { label: "Déjà facturé HT", value: (d.invoiced || "–").replace(" FCFA", "") },
              { label: "Livraison", value: d.delivery || "–", text: true },
              { label: "Facturation", value: d.invoicing || "–", text: true },
            ]}
          />
          <div>
            <Label>Avancement</Label>
            <Steps steps={d.steps} vertical />
          </div>
          {d.info && <p className="text-[12.5px] leading-relaxed text-ink-3">{d.info}</p>}
        </>
      )}
      {tab === "Lignes" && (
        <div>
          {d.lines.map((l, i) => (
            <div key={i} className="border-b border-line-soft py-[7px] text-[12.5px] text-ink-2 last:border-0">
              {l}
            </div>
          ))}
          <div className="num mt-2 flex justify-between rounded-[6px] bg-surface px-2.5 py-2 text-[12.5px]">
            <span className="text-ink-3">HT {d.total_ht} · TVA {d.tva}</span>
            <span className="font-medium">{d.total_ttc}</span>
          </div>
        </div>
      )}
      {tab === "Paiements" && (
        <div className="flex flex-col gap-3">
          <Steps steps={d.steps.slice(3)} vertical />
          <p className="text-[12.5px] leading-relaxed text-ink-3">{d.info || "Rien à encaisser pour cette commande."}</p>
        </div>
      )}
    </>
  );
}

export function ContextPanel({ target, axelorUrl, live, onAct, onClose, sheet = false, refresh = 0 }: Props) {
  const [data, setData] = useState<ContextData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // le composant est recréé à chaque changement d'objet (clé) : ici, on relit sans effacer la fiche affichée
    let alive = true;
    api
      .context(target.kind, target.code)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(null);
      })
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : "Fiche indisponible."));
    return () => {
      alive = false;
    };
  }, [target.kind, target.code, refresh]);

  const Icon = target.kind === "article" ? Package : Receipt;
  const main = data?.actions?.[0];
  const body = (
    <div className="flex flex-col gap-[18px] p-4">
      <div className="flex items-center gap-3">
        <div className={`${target.kind === "article" ? "tone-violet" : "tone-green"} flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-line-2`}>
          <Icon size={22} weight="duotone" className="tone-text" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold">
            {data ? (data.kind === "article" ? data.name : data.code) : target.code}
          </div>
          <div className="truncate font-mono text-[11.5px] text-muted">
            {data ? (data.kind === "article" ? [data.code, data.category].filter(Boolean).join(" · ") : data.name) : "Lecture dans Axelor…"}
          </div>
        </div>
      </div>
      {!data && !error && (
        <div className="flex flex-col gap-2" aria-hidden>
          <div className="h-7 rounded-[7px] bg-seg" />
          <div className="h-[104px] rounded-[8px] bg-seg" />
        </div>
      )}
      {error && <p className="text-[12.5px] text-ink-3">{error}</p>}
      {data?.kind === "article" && <ArticleView d={data} />}
      {data?.kind === "commande" && <OrderView d={data} />}
      {data && (main || axelorUrl) && (
        <div className="flex flex-col gap-1.5">
          {main && (
            <button
              type="button"
              disabled={!live}
              onClick={() => onAct(main)}
              className="btn-accent h-9 rounded-[10px] text-[13.5px] font-semibold disabled:opacity-40"
            >
              {main.label}
            </button>
          )}
          {axelorUrl && (
            <a
              href={axelorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center justify-center gap-1.5 rounded-[7px] border border-line-btn text-[13px] text-ink-2 hover:bg-raised"
            >
              Ouvrir dans Axelor
              <ArrowUpRight size={12} className="text-ink-3" aria-hidden />
            </a>
          )}
        </div>
      )}
    </div>
  );

  if (sheet) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col justify-end">
        <div className="absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
        <aside aria-label="Contexte" className="sheet-up relative max-h-[82vh] overflow-y-auto rounded-t-[12px] border-t border-line-2 bg-side pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-center pt-2" aria-hidden>
            <span className="h-1 w-9 rounded-full bg-gauge" />
          </div>
          <div className="flex items-center justify-between px-4 pt-1 text-[12px] text-muted">
            Contexte
            <button type="button" onClick={onClose} aria-label="Fermer le panneau de contexte" className="flex h-8 w-8 items-center justify-center rounded-[6px] hover:bg-raised">
              <X size={15} />
            </button>
          </div>
          {body}
        </aside>
      </div>
    );
  }
  return (
    <aside aria-label="Contexte" className="flex w-[312px] shrink-0 flex-col border-l border-line bg-side">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4 text-[12px] text-muted">
        Contexte
        <button type="button" onClick={onClose} aria-label="Fermer le panneau de contexte" className="flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-raised hover:text-ink-2">
          <X size={14} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
    </aside>
  );
}
