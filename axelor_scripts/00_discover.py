"""Reconnaissance de l'instance Axelor, en lecture seule.

Vérifie la connexion et la clé d'API, puis pour chaque modèle utile :
- s'il est accessible et combien d'enregistrements il contient ;
- ses champs (nom, type, obligatoire, cible) -> discovery/fields_<Modele>.json ;
- quelques enregistrements existants (noms) pour les modèles de référence.
Produit discovery/REPORT.md, à renvoyer tel quel.
Usage : python 00_discover.py
"""
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError

MODELS = [
    "com.axelor.apps.base.db.Company",
    "com.axelor.apps.base.db.Currency",
    "com.axelor.apps.base.db.Unit",
    "com.axelor.apps.base.db.ProductCategory",
    "com.axelor.apps.base.db.Product",
    "com.axelor.apps.base.db.Partner",
    "com.axelor.apps.stock.db.StockLocation",
    "com.axelor.apps.stock.db.StockRules",
    "com.axelor.apps.stock.db.StockMove",
    "com.axelor.apps.stock.db.Inventory",
    "com.axelor.apps.sale.db.SaleOrder",
    "com.axelor.apps.base.db.PriceList",
    "com.axelor.apps.account.db.PaymentMode",
    "com.axelor.apps.account.db.AccountConfig",
    "com.axelor.auth.db.User",
    "com.axelor.auth.db.Group",
]
# Pour ces modèles, on liste les enregistrements existants
SHOW_NAMES = {
    "com.axelor.apps.base.db.Company": ["name", "code"],
    "com.axelor.apps.base.db.Currency": ["name", "code"],
    "com.axelor.apps.base.db.Unit": ["name", "labelToPrinting"],
    "com.axelor.apps.base.db.ProductCategory": ["name", "code"],
    "com.axelor.apps.stock.db.StockLocation": ["name", "typeSelect"],
    "com.axelor.apps.account.db.PaymentMode": ["name", "code"],
    "com.axelor.auth.db.Group": ["name", "code"],
}


def extract_fields(meta):
    """La forme exacte de /ws/meta/fields varie selon la version : on cherche la liste de champs."""
    data = meta.get("data", meta) if isinstance(meta, dict) else meta
    if isinstance(data, dict):
        for k in ("fields", "items"):
            if isinstance(data.get(k), list):
                return data[k]
    if isinstance(data, list):
        return data
    return []


def main():
    os.makedirs("discovery", exist_ok=True)
    ax = Axelor(dry_run=True)
    lines = [f"# Reconnaissance Axelor — {datetime.now():%Y-%m-%d %H:%M}", "", f"URL : {ax.base}", ""]

    # Connexion
    try:
        rows, total = ax.search("com.axelor.apps.base.db.Company", fields=["id", "name"], limit=5)
        lines.append(f"Connexion et clé d'API : OK ({total} société(s))")
    except AxelorError as e:
        lines.append(f"Connexion : ÉCHEC — {e}")
        lines.append("Vérifier AXELOR_URL (chemin de contexte éventuel, ex. /axelor-erp) et la clé.")
        open("discovery/REPORT.md", "w").write("\n".join(lines))
        print("\n".join(lines))
        return

    lines += ["", "| Modèle | Accès | Enregistrements | Champs obligatoires |", "| --- | --- | --- | --- |"]
    details = []
    for model in MODELS:
        short = model.rsplit(".", 1)[-1]
        try:
            _, total = ax.search(model, limit=1)
            access = "OK"
        except AxelorError as e:
            lines.append(f"| {short} | ÉCHEC : {str(e)[:120]} | | |")
            continue
        required = ""
        try:
            meta = ax.fields(model)
            json.dump(meta, open(f"discovery/fields_{short}.json", "w"), ensure_ascii=False, indent=1)
            flds = extract_fields(meta)
            req = [f.get("name") for f in flds if isinstance(f, dict) and f.get("required")]
            required = ", ".join(req) if req else "(aucun signalé)"
        except AxelorError as e:
            required = f"meta indisponible : {str(e)[:80]}"
        lines.append(f"| {short} | {access} | {total} | {required} |")

        if model in SHOW_NAMES:
            try:
                recs, _ = ax.search(model, fields=["id"] + SHOW_NAMES[model], limit=50)
                vals = [" / ".join(str(r.get(f)) for f in SHOW_NAMES[model]) for r in recs]
                details.append(f"- **{short}** : " + ("; ".join(vals) if vals else "aucun"))
            except AxelorError as e:
                details.append(f"- **{short}** : erreur {str(e)[:100]}")

    lines += ["", "## Données existantes", ""] + details
    lines += ["", "Les descriptions complètes des champs sont dans discovery/fields_*.json."]
    open("discovery/REPORT.md", "w").write("\n".join(lines))
    print("\n".join(lines))


if __name__ == "__main__":
    main()
