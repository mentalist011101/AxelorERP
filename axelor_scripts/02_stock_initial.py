"""Prépare les inventaires de départ (Réserve et Boutique) avec leurs lignes de quantités.

Le script crée seulement l'inventaire en brouillon et ses lignes « Quantité réelle ».
Les étapes de validation se font ensuite dans l'interface (Stock → Inventaire) :
Planifier → Démarrer → Terminer → Valider. C'est la validation qui crée les mouvements de stock.

Usage :
  python 02_stock_initial.py --discover   # lecture seule : champs et valeurs de Inventory / InventoryLine
  python 02_stock_initial.py              # dry-run
  python 02_stock_initial.py --apply      # écrit (sauvegarde avant !)

Relançable : un inventaire déjà créé (même description) n'est pas recréé ; seules les lignes
manquantes sont ajoutées, et seulement tant qu'il est en brouillon.
AVANT le premier --apply : vérifier FIELDS et SELECT avec --discover.
"""
import argparse
import json
import os
from datetime import date, datetime

from axelor_api import Axelor, AxelorError, ref

M = {
    "company": "com.axelor.apps.base.db.Company",
    "location": "com.axelor.apps.stock.db.StockLocation",
    "product": "com.axelor.apps.base.db.Product",
    "inventory": "com.axelor.apps.stock.db.Inventory",
    "line": "com.axelor.apps.stock.db.InventoryLine",
}

# Noms supposés, à confirmer avec --discover
FIELDS = {
    "inv_location": "stockLocation",
    "inv_company": "company",
    "inv_type": "typeSelect",
    "inv_status": "statusSelect",
    "inv_description": "description",
    "line_inventory": "inventory",
    "line_product": "product",
    "line_location": "stockLocation",
    "line_unit": "unit",
    "line_real_qty": "realQty",
    "line_current_qty": "currentQty",
    "line_price": "price",
}
SELECT = {
    "inv_type_annual": 1,   # « Annuel » : à confirmer
    "inv_status_draft": 1,  # « Brouillon » : à confirmer
}


def discover(ax):
    out = []
    for key in ("inventory", "line"):
        model = M[key]
        meta = ax.fields(model)
        os.makedirs("discovery", exist_ok=True)
        short = model.rsplit(".", 1)[-1]
        json.dump(meta, open(f"discovery/fields_{short}.json", "w"), ensure_ascii=False, indent=1)
        data = meta.get("data", meta)
        flds = data.get("fields", []) if isinstance(data, dict) else data
        out.append(f"## {short}")
        for f in flds:
            if not isinstance(f, dict):
                continue
            sel = f.get("selectionList") or f.get("selection")
            extra = f" · sélection : {sel}" if sel else ""
            req = " · OBLIGATOIRE" if f.get("required") else ""
            out.append(f"- {f.get('name')} ({f.get('type')}{', → ' + f['target'] if f.get('target') else ''}){req}{extra}")
        out.append("")
    rows, total = ax.search(M["inventory"], fields=["id", FIELDS["inv_description"], FIELDS["inv_status"],
                                                    FIELDS["inv_type"], FIELDS["inv_location"]], limit=50)
    out.append(f"## Inventaires existants ({total})")
    for r in rows:
        out.append(f"- id {r['id']} · {r.get(FIELDS['inv_description'])} · statut {r.get(FIELDS['inv_status'])} "
                   f"· type {r.get(FIELDS['inv_type'])} · emplacement {r.get(FIELDS['inv_location'])}")
    return out


def prepare(ax, data):
    company = ax.find_one(M["company"], "name", data["company"], fields=["id"])
    if not company:
        raise SystemExit(f"Société « {data['company']} » introuvable.")

    for inv in data["inventories"]:
        loc = ax.find_one(M["location"], "name", inv["location"], fields=["id", "name"])
        if not loc:
            raise AxelorError(f"Emplacement « {inv['location']} » introuvable")

        existing = ax.find_one(M["inventory"], FIELDS["inv_description"], inv["description"],
                               fields=["id", "version", FIELDS["inv_status"]])
        if existing and existing.get(FIELDS["inv_status"]) in (0, None):
            # inventaire créé par une ancienne version du script, sans statut : on le remet en Brouillon
            existing = ax.update(M["inventory"], existing["id"], existing["version"],
                                 {FIELDS["inv_status"]: SELECT["inv_status_draft"]}) if not ax.dry_run else \
                {**existing, FIELDS["inv_status"]: SELECT["inv_status_draft"]}
            ax.log.append(("A REMETTRE EN BROUILLON (dry-run)" if ax.dry_run else "REMIS EN BROUILLON",
                           M["inventory"], inv["description"]))
        if existing:
            if existing.get(FIELDS["inv_status"]) != SELECT["inv_status_draft"]:
                ax.log.append(("NON BROUILLON, ignoré", M["inventory"], inv["description"]))
                continue
            header = existing
            ax.log.append(("EXISTE", M["inventory"], inv["description"]))
            present, _ = ax.search(M["line"], [{"fieldName": f"{FIELDS['line_inventory']}.id", "operator": "=",
                                                "value": existing["id"]}],
                                   fields=["id", f"{FIELDS['line_product']}.code"], limit=1000)
            done = {r.get(f"{FIELDS['line_product']}.code") for r in present}
        else:
            header = ax.create(M["inventory"], {
                FIELDS["inv_description"]: inv["description"],
                FIELDS["inv_location"]: ref(loc),
                FIELDS["inv_company"]: ref(company),
                FIELDS["inv_type"]: SELECT["inv_type_annual"],
                FIELDS["inv_status"]: 1,  # Brouillon (sinon 0, valeur hors liste)
                # obligatoires pour « Planifier » : l'inventaire initial se fait le jour même
                "plannedStartDateT": f"{date.today():%Y-%m-%d}T08:00:00Z",
                "plannedEndDateT": f"{date.today():%Y-%m-%d}T18:00:00Z",
            })
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉ", M["inventory"], inv["description"]))
            done = set()

        for code, qty in inv["lines"].items():
            if code in done:
                ax.log.append(("LIGNE EXISTE", M["line"], f"{inv['location']} · {code}"))
                continue
            prod = ax.find_one(M["product"], "code", code, fields=["id", "code", "unit", "purchasePrice"])
            if not prod:
                raise AxelorError(f"Article de code {code} introuvable")
            line = {
                FIELDS["line_inventory"]: ref(header) if header.get("id") else None,
                FIELDS["line_product"]: ref(prod),
                FIELDS["line_location"]: ref(loc),
                FIELDS["line_unit"]: prod.get("unit"),
                FIELDS["line_current_qty"]: 0,
                FIELDS["line_real_qty"]: qty,
                # valorise le stock de départ : sans prix, le PMP part de 0 et la marge des premières ventes aussi
                # (prix d'achat fictifs dans data/reference_dlec.json tant que DLEC n'a pas donné les vrais)
                FIELDS["line_price"]: prod.get("purchasePrice") or None,
            }
            ax.create(M["line"], {k: v for k, v in line.items() if v is not None})
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉ", M["line"], f"{inv['location']} · {code} = {qty} à {prod.get('purchasePrice')}"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--discover", action="store_true")
    ap.add_argument("--data", default="data/stock_initial_dlec.json")
    args = ap.parse_args()

    ax = Axelor(dry_run=not args.apply)
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}"
    os.makedirs("reports", exist_ok=True)

    if args.discover:
        lines = [f"# Reconnaissance inventaires — {stamp}", ""] + discover(ax)
        path = f"reports/stock_discover_{stamp}.md"
    else:
        data = json.load(open(args.data, encoding="utf-8"))
        error = None
        try:
            prepare(ax, data)
        except AxelorError as e:
            error = str(e)
        mode = "APPLY" if args.apply else "DRY-RUN"
        lines = [f"# Stock de départ — {mode} — {stamp}", ""]
        lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
        if error:
            lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]
        path = f"reports/stock_{mode.lower()}_{stamp}.md"

    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
