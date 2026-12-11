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


PRODUCT = "com.axelor.apps.base.db.Product"
PRODUCT_COMPANY = "com.axelor.apps.base.db.ProductCompany"
APP_BASE = "com.axelor.studio.db.AppBase"


def resolve_app_value(ax, value):
    """{"product_fields": ["avgPrice", ...]} → références vers les MetaField de Product (champs
    « propres à la société » de l'application Base). Les autres valeurs passent telles quelles."""
    if not (isinstance(value, dict) and "product_fields" in value):
        return value
    names = value["product_fields"]
    rows, _ = ax.search("com.axelor.meta.db.MetaField", [
        {"fieldName": "metaModel.fullName", "operator": "=", "value": PRODUCT},
        {"fieldName": "name", "operator": "in", "value": names}], fields=["id", "name"], limit=50)
    missing = set(names) - {r["name"] for r in rows}
    if missing:
        raise AxelorError(f"Champs d'article inconnus : {sorted(missing)}")
    return [ref(r) for r in rows]


def product_companies(ax, cfg, company):
    """Avec des champs d'article propres à la société (AppBase), Axelor ne calcule le prix moyen
    pondéré par société que pour les articles qui ont une ligne ProductCompany pour cette société
    (WeightedAveragePriceServiceImpl) ; sinon il écrit sur la fiche article, commune à toutes.
    Ces lignes sont créées par Axelor quand l'article est enregistré (ProductStockRepositorySave),
    pour chaque société qui a une configuration de stock avec un emplacement de réception :
    comme ImportStockConfig d'AOS, on réenregistre les articles qui n'en ont pas.
    La ligne reprend le coût de la fiche article ; son prix moyen est recalculé sur le stock de la
    société. L'aperçu montre ces valeurs, et signale toute ligne créée pour une autre société."""
    wanted = (cfg.get("app_configs", {}).get(APP_BASE) or {}).get("companySpecificProductFieldsSet")
    app = ax.search(APP_BASE, fields=["companySpecificProductFieldsSet", "enableMultiCompany"], limit=1)[0][0]
    active = (app.get("companySpecificProductFieldsSet") or []) if not ax.dry_run or wanted is None \
        else wanted.get("product_fields", [])
    if not active or not app.get("enableMultiCompany"):
        return
    cid = company["id"]
    eligible = {}
    for sc in ax.search(M["stock"], fields=["company", "receiptDefaultStockLocation"], limit=100)[0]:
        if sc.get("company") and sc.get("receiptDefaultStockLocation"):
            eligible[sc["company"]["id"]] = sc["company"].get("name")
    if cid not in eligible and cfg["module_configs"].get("stock", {}).get("receiptDefaultStockLocation"):
        eligible[cid] = company["name"]  # configuration de stock créée plus haut (dry-run)
    if not eligible:
        return
    pcs = [pc for pc in ax.search(PRODUCT_COMPANY, fields=["product", "company"], limit=5000)[0]
           if pc.get("product") and pc.get("company")]
    existing = {(pc["product"]["id"], pc["company"]["id"]) for pc in pcs}
    pc_ids = {pc["id"] for pc in pcs}
    # ProductCompany hérite de Product : une recherche sur Product renvoie aussi ces lignes
    products = [p for p in ax.search(PRODUCT, fields=["id", "version", "code", "avgPrice", "costPrice"], limit=5000)[0]
                if p["id"] not in pc_ids]
    lines = ax.search("com.axelor.apps.stock.db.StockLocationLine",
                      [{"fieldName": "stockLocation.typeSelect", "operator": "!=", "value": LOCATION_VIRTUAL},
                       {"fieldName": "product", "operator": "notNull"}],
                      fields=["product", "currentQty", "avgPrice", "stockLocation.company.id"], limit=10000)[0]

    def avg(pid, comp):
        """Même calcul qu'Axelor (computeAvgPriceForCompany) : moyenne pondérée par les quantités."""
        qty = val = 0.0
        for ln in lines:
            if ln["product"]["id"] == pid and ln.get("stockLocation.company.id") == comp:
                q = float(ln.get("currentQty") or 0)
                qty += q
                val += q * float(ln.get("avgPrice") or 0)
        return round(val / qty, 2) if qty else 0.0

    done = 0
    for p in products:
        missing = [c for c in eligible if (p["id"], c) not in existing]
        if not missing:
            done += 1
            continue
        for c in missing:
            pmp, before = avg(p["id"], c), float(p.get("avgPrice") or 0)
            label = "A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE"
            if c != cid:
                label = f"ATTENTION autre société — {label}"
                if pmp != before:
                    label += f" — PMP {before:.2f} → {pmp:.2f}"
            ax.log.append((label, PRODUCT_COMPANY,
                           f"{p['code']} · {eligible[c]} · PMP {pmp:.2f} · coût {float(p.get("costPrice") or 0):.2f}"))
        ax.update(PRODUCT, p["id"], p["version"], {})  # l'enregistrement crée les lignes manquantes
    if done:
        ax.log.append(("INCHANGÉES", PRODUCT_COMPANY, f"{done} article(s) déjà par société"))
    if not ax.dry_run:
        have = {pc["product"]["id"] for pc in ax.search(
            PRODUCT_COMPANY, [{"fieldName": "company.id", "operator": "=", "value": cid}],
            fields=["product"], limit=5000)[0] if pc.get("product")}
        lost = [p["code"] for p in products if p["id"] not in have]
        if lost:
            raise AxelorError(f"Lignes par société non créées pour {company['name']} : {lost[:10]}")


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
        wanted = {f: v for f, v in wanted.items() if not f.startswith("_")}
        meta = meta_fields(ax, model)
        unknown = [f for f in wanted if f not in meta]
        if unknown:
            raise AxelorError(f"{model} : champs inconnus {unknown}")
        wanted = {f: resolve_app_value(ax, v) for f, v in wanted.items()}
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

    # 4 bis. Lignes par société des articles (prix moyen et coût propres à chaque société)
    product_companies(ax, cfg, company)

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
