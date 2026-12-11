"""Reconnaissance (lecture seule) avant la mise en place de la société : droits, utilisateurs, messagerie.

Pour chaque modèle utile au lot 1, enregistre ses champs dans discovery/ et liste l'existant.
Vérifie aussi que les champs à masquer de config/config_dlec.json existent bien.
Produit reports/setup_discover_<horodatage>.md, à renvoyer tel quel.
Usage : python 03_discover_setup.py
"""
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError

MODELS = {
    "Group": ("com.axelor.auth.db.Group", ["code", "name"]),
    "Role": ("com.axelor.auth.db.Role", ["name"]),
    "Permission": ("com.axelor.auth.db.Permission", ["name", "object"]),
    "MetaPermission": ("com.axelor.meta.db.MetaPermission", ["name", "object"]),
    "MetaPermissionRule": ("com.axelor.meta.db.MetaPermissionRule", ["field"]),
    "User": ("com.axelor.auth.db.User", ["code", "name", "email"]),
    "PaymentMode": ("com.axelor.apps.account.db.PaymentMode", ["code", "name"]),
    "EmailAccount": ("com.axelor.message.db.EmailAccount", ["name", "host", "port"]),
    "AccountConfig": ("com.axelor.apps.account.db.AccountConfig", ["company"]),
    "Journal": ("com.axelor.apps.account.db.Journal", ["code", "name"]),
    "Account": ("com.axelor.apps.account.db.Account", ["code"]),
}


def field_list(meta):
    data = meta.get("data", meta) if isinstance(meta, dict) else meta
    if isinstance(data, dict):
        return data.get("fields") or []
    return data if isinstance(data, list) else []


def describe(f):
    sel = f.get("selectionList") or f.get("selection")
    tgt = f" → {f['target']}" if f.get("target") else ""
    req = " · OBLIGATOIRE" if f.get("required") else ""
    return f"`{f.get('name')}` ({f.get('type')}{tgt}){req}" + (f" · sélection {sel}" if sel else "")


def main():
    os.makedirs("discovery", exist_ok=True)
    os.makedirs("reports", exist_ok=True)
    ax = Axelor(dry_run=True)
    cfg = json.load(open("config/config_dlec.json", encoding="utf-8"))
    out = [f"# Reconnaissance du lot 1 — {datetime.now():%Y-%m-%d %H:%M:%S}", ""]
    known_fields = {}

    for short, (model, show) in MODELS.items():
        out.append(f"## {short} (`{model}`)")
        try:
            meta = ax.fields(model)
            json.dump(meta, open(f"discovery/fields_{short}.json", "w"), ensure_ascii=False, indent=1)
            flds = [f for f in field_list(meta) if isinstance(f, dict)]
            known_fields[model] = {f.get("name") for f in flds}
            req = [describe(f) for f in flds if f.get("required")]
            out.append("Champs obligatoires : " + ("; ".join(req) if req else "aucun signalé"))
            interesting = [describe(f) for f in flds if f.get("name") in (
                "roles", "permissions", "metaPermissions", "rules", "group", "activeCompany", "companySet",
                "password", "forcePasswordChange", "blocked", "canRead", "canWrite", "canExport", "hideIf",
                "readonlyIf", "inOutSelect", "typeSelect", "serverTypeSelect", "securitySelect", "isDefault",
                "isValid", "login", "fromAddress", "mfaEnabled", "mfaMethods")]
            if interesting:
                out.append("Champs utiles : " + "; ".join(interesting))
            rows, total = ax.search(model, fields=["id"] + show, limit=30)
            out.append(f"Existant ({total}) : " + ("; ".join(
                " / ".join(str(r.get(k)) for k in show) for r in rows) or "aucun"))
        except AxelorError as e:
            out.append(f"ÉCHEC : {str(e)[:300]}")
        out.append("")

    out.append("## Champs à masquer de config_dlec.json")
    for mp in cfg["meta_permissions"]:
        model = mp["object"]
        try:
            if model not in known_fields:
                known_fields[model] = {f.get("name") for f in field_list(ax.fields(model)) if isinstance(f, dict)}
            for f in mp["fields"]:
                status = "existe" if f in known_fields[model] else "INTROUVABLE"
                out.append(f"- {model.rsplit('.', 1)[-1]}.{f} : {status}")
        except AxelorError as e:
            out.append(f"- {model} : ÉCHEC {str(e)[:200]}")

    path = f"reports/setup_discover_{datetime.now():%Y%m%d_%H%M%S}.md"
    open(path, "w", encoding="utf-8").write("\n".join(out))
    print("\n".join(out))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
