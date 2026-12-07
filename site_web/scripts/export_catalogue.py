"""Exporte le catalogue public de DLEC depuis Axelor vers site_web/data/catalogue.json.

Le site est statique (GitHub Pages) : il ne parle JAMAIS directement à Axelor.
Ce script tourne à la main (ou en CI plus tard) là où Axelor est joignable, et produit un JSON public.

Sécurité : seuls les champs de LISTE_BLANCHE sortent. Jamais de prix d'achat, de coût, de marge,
de quantité exacte, de fournisseur ni d'identifiant interne. Le script s'arrête si un champ interdit
apparaît dans la sortie.

Usage (depuis la racine du dépôt) :
  python site_web/scripts/export_catalogue.py            # écrit site_web/data/catalogue.json
  python site_web/scripts/export_catalogue.py --dry-run  # affiche sans écrire
Prérequis : axelor_scripts/.env (AXELOR_URL, AXELOR_API_KEY), comme pour les autres scripts.
"""
import argparse
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "axelor_scripts"))
os.chdir(os.path.join(ROOT, "axelor_scripts"))  # pour que axelor_api trouve le .env

from axelor_api import Axelor, AxelorError  # noqa: E402

PRODUCT = "com.axelor.apps.base.db.Product"
CATEGORY = "com.axelor.apps.base.db.ProductCategory"
STOCK_LINE = "com.axelor.apps.stock.db.StockLocationLine"
LOCATIONS = ("Réserve", "Boutique")          # emplacements comptés pour la disponibilité
SEUIL_FAIBLE = 5                              # 1..5 pièces => « stock faible »

LISTE_BLANCHE = {"code", "name", "category", "price", "availability", "image", "description"}
INTERDITS = ("purchase", "cost", "margin", "markup", "supplier", "qty", "quantity")


def availability(q):
    if q is None:
        return "inconnu"
    if q <= 0:
        return "sur_commande"
    return "stock_faible" if q <= SEUIL_FAIBLE else "en_stock"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--out", default=os.path.join(ROOT, "site_web", "data", "catalogue.json"))
    args = ap.parse_args()

    ax = Axelor(dry_run=True)  # lecture seule
    cats, _ = ax.search(CATEGORY, fields=["id", "code", "name"], limit=500)
    prods, _ = ax.search(
        PRODUCT,
        [{"fieldName": "sellable", "operator": "=", "value": True},
         {"fieldName": "productTypeSelect", "operator": "=", "value": "storable"}],
        fields=["id", "code", "name", "salePrice", "productCategory.code", "description"],
        limit=5000,
    )

    qty = {}
    try:
        lines, _ = ax.search(STOCK_LINE, fields=["product.id", "stockLocation.name", "currentQty"], limit=20000)
        for ln in lines:
            if ln.get("stockLocation.name") in LOCATIONS and ln.get("product.id"):
                pid = ln["product.id"]
                qty[pid] = qty.get(pid, 0) + float(ln.get("currentQty") or 0)
        stock_known = True
    except AxelorError as e:
        print(f"Stock illisible, disponibilité « inconnu » : {str(e)[:200]}", file=sys.stderr)
        stock_known = False

    products = []
    for p in prods:
        products.append({
            "code": p.get("code"),
            "name": " ".join(str(p.get("name") or "").split()),
            "category": p.get("productCategory.code"),
            "price": round(float(p.get("salePrice") or 0)),
            "availability": availability(qty.get(p["id"], 0) if stock_known else None),
            "image": None,
            "description": p.get("description") or None,
        })

    out = {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "source": "axelor",
        "currency": "XAF",
        "categories": [{"code": c.get("code"), "name": c.get("name")} for c in cats],
        "products": sorted(products, key=lambda x: (x["category"] or "", x["name"])),
    }

    # garde-fou : aucun champ hors liste blanche, aucun nom suspect
    for prod in out["products"]:
        extra = set(prod) - LISTE_BLANCHE
        if extra:
            sys.exit(f"Champ non autorisé dans l'export : {extra}")
    texte = json.dumps(out, ensure_ascii=False)
    for mot in INTERDITS:
        if f'"{mot}' in texte.lower():
            sys.exit(f"Clé interdite détectée dans l'export : {mot}")

    if args.dry_run:
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"{len(products)} articles exportés vers {args.out}")


if __name__ == "__main__":
    main()
