"""Charge les données de référence de DLEC dans Axelor.

Ordre : unités, catégories, emplacements, partenaires, articles et prestations, motifs d'annulation.
- Par défaut : dry-run (n'écrit rien, affiche ce qui serait créé ou mis à jour).
- Avec --apply : écrit réellement. Faire une sauvegarde avant (bash scripts/backup.sh).
- Chaque enregistrement est retrouvé par son NOM (espaces en trop et casse ignorés) :
  s'il existe, les champs qui diffèrent sont mis à jour (codes, unité, prix...) ; sinon il est créé.
  Les données saisies à la main sont donc alignées sur le JSON, sans doublon.

Usage : python 01_seed_reference.py [--apply] [--only units,categories,locations,partners,products,cancel_reasons]
"""
import argparse
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError, norm, ref

M = {
    "company": "com.axelor.apps.base.db.Company",
    "unit": "com.axelor.apps.base.db.Unit",
    "category": "com.axelor.apps.base.db.ProductCategory",
    "location": "com.axelor.apps.stock.db.StockLocation",
    "partner": "com.axelor.apps.base.db.Partner",
    "product": "com.axelor.apps.base.db.Product",
    "currency": "com.axelor.apps.base.db.Currency",
    "payment_mode": "com.axelor.apps.account.db.PaymentMode",
    "payment_condition": "com.axelor.apps.account.db.PaymentCondition",
    "cancel_reason": "com.axelor.apps.base.db.CancelReason",
}

# Vérifiés par la reconnaissance du 23/11/2026 (Axelor Open Suite 9.0.20)
SELECT = {
    "location_internal": 1,     # 1=Interne
    "partner_company": 1,       # 1=Société
    "cost_type_pmp": 3,         # 3=PMP
}


def seed(ax, data, only):
    company = ax.find_one(M["company"], "name", data["company"], fields=["id", "name"])
    if not company:
        raise SystemExit(f"Société « {data['company']} » introuvable.")

    units, cats = {}, {}
    if "units" in only or "products" in only:
        for u in data["units"]:
            units[norm(u["name"])] = ax.upsert_by_name(M["unit"], dict(u))

    if "categories" in only or "products" in only:
        for c in data["categories"]:
            cats[c["code"]] = ax.upsert_by_name(M["category"], dict(c))

    if "locations" in only:
        loc_address = data.get("partner_defaults", {}).get("address")
        for loc in data["locations"]:
            rec = ax.upsert_by_name(M["location"], {
                "name": loc["name"],
                "typeSelect": SELECT["location_internal"],
                "company": ref(company),
            })
            # AOS (SaleOrderServiceSupplychainImpl.isIncotermRequired) exige un Incoterm à la confirmation
            # dès que le pays de livraison diffère du pays de l'adresse de l'emplacement : sans adresse,
            # l'emplacement n'a pas de pays et chaque vente locale demande un Incoterm.
            if loc_address:
                ax.ensure_address(M["location"], {**rec, "name": loc["name"]}, loc_address, partner=False)

    if "partners" in only:
        # Valeurs par défaut reprises par les devis et factures : sans devise, un devis ne s'enregistre pas.
        d = data.get("partner_defaults", {})
        cur = ax.find_one(M["currency"], "code", d.get("currency", "XAF"), fields=["id", "code"])
        if not cur:
            raise AxelorError(f"Devise {d.get('currency', 'XAF')} introuvable")

        def optional(model, code):
            if not code:
                return None
            row = ax.find_one(model, "code", code, fields=["id", "code"])
            if not row:
                ax.log.append(("ATTENTION introuvable, non renseigné", model, code))
            return ref(row) if row else None

        for pc in data.get("payment_conditions", []):  # la table est vide sur une base neuve
            ax.upsert_by_name(M["payment_condition"], {
                "code": pc["code"], "name": pc["name"], "isFree": False,
                "paymentConditionLineList": [{"sequence": 0, "typeSelect": 1, "periodTypeSelect": 1,
                                              "paymentTime": pc.get("days", 0), "paymentPercentage": 100,
                                              "isFree": False, "isHoldback": False}],
            }, name_field="code", create_only=("paymentConditionLineList",))
        pm_in = optional(M["payment_mode"], d.get("in_payment_mode"))
        pm_out = optional(M["payment_mode"], d.get("out_payment_mode"))
        cond = optional(M["payment_condition"], d.get("payment_condition"))
        for p in data["partners"]:
            extra = {"currency": ref(cur)}
            if p["role"] == "client":
                extra |= {k: v for k, v in (("inPaymentMode", pm_in), ("paymentCondition", cond)) if v}
            if p["role"] == "fournisseur":
                # Côté achats, AOS lit outPaymentCondition (« condition de paiement sortant ») ;
                # paymentCondition est la condition « entrant », celle des ventes.
                extra |= {k: v for k, v in (("outPaymentMode", pm_out), ("outPaymentCondition", cond)) if v}
            rec = ax.upsert_by_name(M["partner"], {**extra, 
                "name": p["name"],
                "partnerTypeSelect": SELECT["partner_company"],
                "isCustomer": p["role"] == "client",
                "isSupplier": p["role"] == "fournisseur",
                "isCarrier": p["role"] == "transporteur",
                # sans société, le partenaire n'est proposé dans aucun devis ni commande de la société
                "companySet": [ref(company)],
            })
            if p["role"] in ("client", "fournisseur") and d.get("address"):
                # sans adresse de facturation, une facture ne peut pas être validée
                ax.ensure_address(M["partner"], {**rec, "name": p["name"]}, d["address"])

    if "products" in only:
        unit = units.get(norm(data["default_unit"]))
        for pr in data["products"]:
            ax.upsert_by_name(M["product"], {
                "name": pr["name"],
                "code": pr["code"],
                "productTypeSelect": "storable",
                "productCategory": ref(cats.get(pr["category"])),
                "unit": ref(unit),
                "sellable": True,
                "purchasable": True,
                "stockManaged": True,
                "salePrice": pr["salePrice"],
                "purchasePrice": pr["purchasePrice"],
                "costTypeSelect": SELECT["cost_type_pmp"],
            })
        for sv in data.get("services", []):
            ax.upsert_by_name(M["product"], {
                "name": sv["name"],
                "code": sv["code"],
                "productTypeSelect": "service",
                "unit": ref(unit),
                "sellable": sv["sellable"],
                "purchasable": sv["purchasable"],
                "stockManaged": False,
            })

    if "cancel_reasons" in only:
        # sans motif, le bouton « Annuler » d'un devis ne peut pas être validé (motif obligatoire)
        for cr in data.get("cancel_reasons", []):
            ax.upsert_by_name(M["cancel_reason"], {"name": cr["name"], "applicationType": cr["applicationType"],
                                                   "freeText": cr.get("freeText", False)})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="écrire réellement (sinon dry-run)")
    ap.add_argument("--data", default="data/reference_dlec.json")
    ap.add_argument("--only", default="units,categories,locations,partners,products,cancel_reasons")
    args = ap.parse_args()
    only = set(args.only.split(","))

    data = json.load(open(args.data, encoding="utf-8"))
    ax = Axelor(dry_run=not args.apply)
    error = None
    try:
        seed(ax, data, only)
    except AxelorError as e:
        error = str(e)

    os.makedirs("reports", exist_ok=True)
    mode = "APPLY" if args.apply else "DRY-RUN"
    lines = [f"# Chargement des références — {mode} — {datetime.now():%Y-%m-%d %H:%M}", ""]
    lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
    if error:
        lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]
    path = f"reports/seed_{mode.lower()}_{datetime.now():%Y%m%d_%H%M%S}.md"
    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
