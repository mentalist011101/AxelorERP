"""Lot 1 bis — configurations des modules de la société (Ventes, Achats, Stock, Supply chain).

Sans ces fiches, Axelor refuse les devis (« You must configure Sales module for company … »).
Dans l'interface, ce sont les fiches créées par Société → onglet Configurations ; ici on les crée par l'API.

Ce que fait le script :
- crée, si elles manquent, les emplacements virtuels de la société (Clients, Fournisseurs, Inventaire),
  sans lesquels un mouvement de stock ou un inventaire ne peut pas être validé ;
- crée la fiche de configuration de chaque module si elle n'existe pas, avec les valeurs de
  config_dlec.json → module_configs ; si elle existe, ne met à jour que les champs listés qui diffèrent ;
- vérifie seulement la configuration comptable (elle vient de l'import SYSCOHADA).

Robustesse :
- chaque champ écrit est d'abord comparé à la description du modèle (/ws/meta/fields) :
  un nom de champ inconnu arrête le script avant toute écriture ;
- les champs obligatoires sans valeur fournie sont signalés dans le rapport.

Usage :
  python 05_module_configs.py --discover   # décrit les modèles et les fiches existantes (aucune écriture)
  python 05_module_configs.py              # dry-run
  python 05_module_configs.py --apply      # écrit (faire une sauvegarde avant)
"""
import argparse
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError, _same, ref

M = {
    "company": "com.axelor.apps.base.db.Company",
    "location": "com.axelor.apps.stock.db.StockLocation",
    "account": "com.axelor.apps.account.db.AccountConfig",
    "sale": "com.axelor.apps.sale.db.SaleConfig",
    "purchase": "com.axelor.apps.purchase.db.PurchaseConfig",
    "stock": "com.axelor.apps.stock.db.StockConfig",
    "supplychain": "com.axelor.apps.supplychain.db.SupplyChainConfig",
}
# La configuration comptable vient de l'import SYSCOHADA ; on n'y écrit que les champs listés dans
# module_configs.account (modèles d'impression : sans eux, la ventilation d'une facture échoue).
ORDER = ["account", "sale", "purchase", "stock", "supplychain"]
LOCATION_VIRTUAL = 3  # StockLocation.typeSelect : 1 interne, 2 externe, 3 virtuel (à confirmer par --discover)


def meta_fields(ax, model):
    """Renvoie {nom: description} des champs du modèle, quel que soit le format de la réponse."""
    js = ax.fields(model)
    data = js.get("data", js) if isinstance(js, dict) else js
    fields = data.get("fields", data) if isinstance(data, dict) else data
    if isinstance(fields, dict):
        return {k: {"name": k, **v} for k, v in fields.items()}
    return {f["name"]: f for f in fields}


def company_config(ax, model, company_id, fields=None):
    rows, _ = ax.search(model, [{"fieldName": "company.id", "operator": "=", "value": company_id}],
                        fields=fields or ["id", "version"], limit=2)
    return rows[0] if rows else None


def resolve(ax, value, company, locations):
    """Traduit les valeurs du JSON :
    {"location": "Réserve"} → référence vers l'emplacement ;
    {"printing_template": "Invoice PDF"} → référence vers le modèle d'impression (PrintingTemplate) de ce nom."""
    if isinstance(value, dict) and "location" in value:
        loc = locations.get(value["location"])
        if not loc:
            raise AxelorError(f"Emplacement « {value['location']} » introuvable pour {company['name']}")
        return ref(loc) or {"id": None, "_dry_run": value["location"]}
    if isinstance(value, dict) and "printing_template" in value:
        tpl = ax.find_one("com.axelor.apps.base.db.PrintingTemplate", "name", value["printing_template"],
                          fields=["id", "name"])
        if not tpl:
            raise AxelorError(f"Modèle d'impression « {value['printing_template']} » introuvable")
        return ref(tpl)
    return value


def discover(ax, cfg, out):
    company = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "name"])
    out += [f"Société : {company}", ""]
    for key in ORDER + ["location"]:
        model = M[key]
        try:
            fields = meta_fields(ax, model)
        except AxelorError as e:
            out += [f"## {model}", "", f"INACCESSIBLE : {e}", ""]
            continue
        required = sorted(n for n, f in fields.items() if f.get("required"))
        relations = sorted(f"{n} → {f.get('target')}" for n, f in fields.items()
                           if f.get("target") and "Location" in str(f.get("target")))
        out += [f"## {model}", "", f"- obligatoires : {', '.join(required) or 'aucun'}",
                f"- liens vers des emplacements : {', '.join(relations) or 'aucun'}"]
        rows, total = ax.search(model, fields=["id", "company"], limit=20)
        out += [f"- fiches existantes ({total}) : " + ", ".join(
            f"#{r['id']} {(r.get('company') or {}).get('name', '?')}" for r in rows), ""]
    sel = meta_fields(ax, M["location"]).get("typeSelect", {})
    out += ["## StockLocation.typeSelect", "", f"`{json.dumps(sel.get('selectionList'), ensure_ascii=False)}`"]


def setup(ax, cfg):
    mc = cfg["module_configs"]
    company = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "name"])
    if not company:
        raise AxelorError(f"Société « {cfg['company']} » introuvable")
    cid = company["id"]

    # 1. Vérifier tous les noms de champs avant d'écrire quoi que ce soit
    metas = {k: meta_fields(ax, M[k]) for k in ORDER}
    for key in ORDER:
        unknown = [f for f in mc.get(key, {}) if not f.startswith("_") and f not in metas[key]]
        if unknown:
            raise AxelorError(f"{M[key]} : champs inconnus {unknown} — corriger module_configs (voir --discover)")
        missing = [n for n, f in metas[key].items() if f.get("required") and n not in ("company", "id", "version")
                   and n not in mc.get(key, {}) and f.get("defaultValue") is None]
        if missing:
            ax.log.append(("ATTENTION obligatoires sans valeur fournie", M[key], ", ".join(sorted(missing))))

    # 2. Emplacements : internes existants + virtuels à créer
    locations = {}
    for name in mc.get("internal_locations", []):
        loc = ax.find_one(M["location"], "name", name, fields=["id", "name", "company"])
        if not loc:
            raise AxelorError(f"Emplacement interne « {name} » introuvable (lancer 01_seed_reference.py)")
        locations[name] = loc
    for name in mc.get("virtual_locations", []):
        locations[name] = ax.upsert_by_name(M["location"], {
            "name": name, "typeSelect": LOCATION_VIRTUAL, "company": ref(company) or {"id": cid},
        })

    # 3. Fiches de configuration
    for key in ORDER:
        wanted = {f: resolve(ax, v, company, locations) for f, v in mc.get(key, {}).items()}
        current = company_config(ax, M[key], cid, fields=["id", "version"] + list(wanted))
        if not current:
            ax.create(M[key], {"company": {"id": cid}, **wanted})
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE", M[key], company["name"]))
            continue
        diff = {f: v for f, v in wanted.items() if not _same(current.get(f), v)}
        if not diff:
            ax.log.append(("INCHANGÉE", M[key], company["name"]))
            continue
        ax.update(M[key], current["id"], current["version"], diff)
        label = "A METTRE À JOUR (dry-run)" if ax.dry_run else "MISE À JOUR"
        ax.log.append((f"{label} [{', '.join(diff)}]", M[key], company["name"]))

    # 4. Réglages des applications (fiches uniques, communes à toutes les sociétés)
    for model, wanted in cfg.get("app_configs", {}).items():
        if model.startswith("_"):
            continue
        meta = meta_fields(ax, model)
        unknown = [f for f in wanted if f not in meta]
        if unknown:
            raise AxelorError(f"{model} : champs inconnus {unknown}")
        rows, _ = ax.search(model, fields=["id", "version", *wanted], limit=2)
        if len(rows) != 1:
            raise AxelorError(f"{model} : {len(rows)} fiche(s) au lieu d'une (application installée ?)")
        diff = {f: v for f, v in wanted.items() if not _same(rows[0].get(f), v)}
        name = model.rsplit(".", 1)[-1]
        if not diff:
            ax.log.append(("INCHANGÉE", model, name))
            continue
        ax.update(model, rows[0]["id"], rows[0]["version"], diff)
        label = "A METTRE À JOUR (dry-run)" if ax.dry_run else "MISE À JOUR"
        ax.log.append((f"{label} [{', '.join(diff)}]", model, name))

    # 5. Comptabilité : vérification seulement
    acc = company_config(ax, M["account"], cid)
    ax.log.append(("VÉRIFIÉE" if acc else "MANQUANTE (import SYSCOHADA à faire)", M["account"], company["name"]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--discover", action="store_true")
    ap.add_argument("--config", default="config/config_dlec.json")
    args = ap.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    ax = Axelor(dry_run=not args.apply or args.discover)
    mode = "DISCOVER" if args.discover else ("APPLY" if args.apply else "DRY-RUN")
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}"
    lines = [f"# Configurations des modules — {mode} — {stamp}", ""]
    error = None
    try:
        if args.discover:
            discover(ax, cfg, lines)
        else:
            setup(ax, cfg)
    except AxelorError as e:
        error = str(e)
    lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
    if error:
        lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]

    os.makedirs("reports", exist_ok=True)
    path = f"reports/module_configs_{mode.lower()}_{stamp}.md"
    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
