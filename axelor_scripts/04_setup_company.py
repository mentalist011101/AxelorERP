"""Lot 1 — met en place la société DLEC à partir de config/config_dlec.json.

Sections (dans cet ordre) : company (création si absente), payment_modes, groups, permissions, meta_permissions, roles, users, email_account.
- menus : ouvre les menus racine listés dans config.menu_roles (et leurs sous-menus) à un rôle DLEC
  par domaine, puis donne ce rôle aux groupes (les menus d'Axelor sont réservés au rôle Admin par défaut).
- permissions : droits par objet (lecture, écriture, création...) rattachés aux groupes ; un objet peut être
  un modèle (com.axelor.apps.base.db.Partner) ou un paquet entier (com.axelor.apps.sale.db.*).
- users : un compte créé à la main est repris par son ancien nom (« previous_name ») ;
  son identifiant, son groupe et sa société sont corrigés, son mot de passe est conservé.
- email_account : compte SMTP par défaut (double authentification par e-mail), lu dans .env ;
  à lancer explicitement avec --only email_account.
- Dry-run par défaut ; --apply pour écrire (sauvegarde avant).
- Relançable : chaque élément est retrouvé par son code ou son nom et mis à jour s'il diffère.
- Les mots de passe ne sont posés qu'à la création (DEFAULT_USER_PASSWORD dans .env),
  avec changement obligatoire à la première connexion ; ils ne sont jamais réécrits.
  Exception : un compte dont le mot de passe est dans .env sous <CODE>_PASSWORD (VENDEUR2_PASSWORD,
  CAISSE_DEMO_PASSWORD…) le reçoit tel quel, sans changement obligatoire (comptes de test).
- La configuration comptable n'est pas modifiée : le script vérifie seulement qu'elle existe.

AVANT le premier --apply : comparer FIELDS et SELECT avec le rapport de 03_discover_setup.py.

Usage : python 04_setup_company.py [--apply] [--only payment_modes,groups,meta_permissions,roles,users]
"""
import argparse
import json
import os
import re
from datetime import datetime

from axelor_api import Axelor, AxelorError, _same, ref

M = {
    "company": "com.axelor.apps.base.db.Company",
    "currency": "com.axelor.apps.base.db.Currency",
    "partner": "com.axelor.apps.base.db.Partner",
    "account_config": "com.axelor.apps.account.db.AccountConfig",
    "payment_mode": "com.axelor.apps.account.db.PaymentMode",
    "group": "com.axelor.auth.db.Group",
    "role": "com.axelor.auth.db.Role",
    "meta_permission": "com.axelor.meta.db.MetaPermission",
    "permission": "com.axelor.auth.db.Permission",
    "menu": "com.axelor.meta.db.MetaMenu",
    "user": "com.axelor.auth.db.User",
    "localization": "com.axelor.apps.base.db.Localization",
    "email_account": "com.axelor.message.db.EmailAccount",
}

# Noms supposés : à vérifier avec 03_discover_setup.py
FIELDS = {
    "pm_in_out": "inOutSelect",
    "mp_rules": "rules",
    "rule_field": "field",
    "rule_read": "canRead",
    "rule_write": "canWrite",
    "rule_export": "canExport",
    "role_meta_permissions": "metaPermissions",
    "group_roles": "roles",
    "group_permissions": "permissions",
    "user_group": "group",
    "user_active_company": "activeCompany",
    "user_force_pwd": "forcePasswordChange",
}
SELECT = {
    "pm_in": 1,   # mode de paiement en encaissement : à confirmer
}
ALL = ["company", "payment_modes", "groups", "permissions", "meta_permissions", "roles", "menus", "users"]  # + "email_account" sur demande


def attach(ax, grp, field, item, label):
    """Ajoute item à la liste field du groupe, sans retirer ce qui s'y trouve déjà."""
    if not grp or not grp.get("id") or not item.get("id"):
        ax.log.append(("A RATTACHER (dry-run)", M["group"], label))
        return
    rows, _ = ax.search(M["group"], [{"fieldName": "id", "operator": "=", "value": grp["id"]}],
                        fields=["id", "version", field], limit=1)
    current = rows[0].get(field) or []
    if any(x.get("id") == item["id"] for x in current):
        ax.log.append(("DÉJÀ RATTACHÉ", M["group"], label))
        return
    ax.update(M["group"], rows[0]["id"], rows[0]["version"],
              {field: [{"id": x["id"]} for x in current] + [{"id": item["id"]}]})
    ax.log.append(("RATTACHÉ" if not ax.dry_run else "A RATTACHER (dry-run)", M["group"], label))


def missing_rules(ax, mp_rec, mp):
    """Ajoute à une MetaPermission existante les champs masqués ajoutés depuis dans la config
    (upsert_by_name ne touche pas aux règles d'une fiche existante)."""
    if not mp_rec.get("id"):
        return  # créée à l'instant (ou à créer) avec toutes ses règles
    rows, _ = ax.search("com.axelor.meta.db.MetaPermissionRule",
                        [{"fieldName": "metaPermission.id", "operator": "=", "value": mp_rec["id"]}],
                        fields=["id", FIELDS["rule_field"]], limit=500)
    have = {r.get(FIELDS["rule_field"]) for r in rows}
    for f in mp["fields"]:
        if f in have:
            continue
        ax.create("com.axelor.meta.db.MetaPermissionRule", {
            "metaPermission": ref(mp_rec), FIELDS["rule_field"]: f,
            FIELDS["rule_read"]: False, FIELDS["rule_write"]: False, FIELDS["rule_export"]: False})
        ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉ", "com.axelor.meta.db.MetaPermissionRule",
                       f"{mp['name']} · {f}"))


def detach(ax, grp, field, item, label):
    """Retire item de la liste field du groupe s'il y figure (la config est la référence)."""
    if not grp or not grp.get("id") or not item.get("id"):
        return
    rows, _ = ax.search(M["group"], [{"fieldName": "id", "operator": "=", "value": grp["id"]}],
                        fields=["id", "version", field], limit=1)
    current = rows[0].get(field) or []
    if not any(x.get("id") == item["id"] for x in current):
        return
    ax.update(M["group"], rows[0]["id"], rows[0]["version"],
              {field: [{"id": x["id"]} for x in current if x.get("id") != item["id"]]})
    ax.log.append(("RETIRÉ" if not ax.dry_run else "A RETIRER (dry-run)", M["group"], label))


def setup(ax, cfg, only):
    company = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "name"])
    if not company and "company" in only:
        cur = ax.find_one(M["currency"], "code", cfg["currency_code"], fields=["id", "code"])
        if not cur:
            raise AxelorError(f"Devise {cfg['currency_code']} introuvable")
        company = ax.create(M["company"], {"name": cfg["company"], "code": cfg.get("company_code", "DLEC"),
                                           "currency": ref(cur)})
        ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE", M["company"], cfg["company"]))
        if ax.dry_run:
            ax.log.append(("ARRÊT DU DRY-RUN", M["company"], "les sections suivantes ont besoin de la société créée"))
            return
    elif company:
        ax.log.append(("EXISTE", M["company"], cfg["company"]))
    if not company:
        raise AxelorError(f"Société « {cfg['company']} » introuvable (ajouter --only company,... pour la créer).")
    if "company" in only:
        # Sans configuration comptable, Axelor refuse de créer le moindre partenaire rattaché à la société
        # (« Veuillez configurer les informations comptables pour la société … ») : on la crée vide,
        # l'étape « plan » la remplit ensuite (comptes, journaux, taxes).
        acc, _ = ax.search(M["account_config"], [{"fieldName": "company.id", "operator": "=", "value": company["id"]}],
                           limit=1)
        if not acc:
            ax.create(M["account_config"], {"company": ref(company)})
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE", M["account_config"], cfg["company"]))
    if "company" in only and cfg.get("company_partner"):
        # Fiche partenaire de la société elle-même (en-têtes, régime de TVA) : absente sur une base neuve.
        cur = ax.find_one(M["currency"], "code", cfg["currency_code"], fields=["id", "code"])
        partner = ax.upsert_by_name(M["partner"], {
            "name": cfg["company_partner"], "partnerTypeSelect": 1,
            "companySet": [{"id": company["id"]}], "currency": ref(cur),
        })
        full = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "version", "partner"]) or {}
        if partner.get("id") and (full.get("partner") or {}).get("id") == partner["id"]:
            ax.log.append(("INCHANGÉ", M["company"], "partenaire de la société"))
        else:
            ax.update(M["company"], company["id"], full.get("version", 0), {"partner": ref(partner) or {"id": None}})
            ax.log.append(("A RATTACHER (dry-run)" if ax.dry_run else "RATTACHÉ", M["company"],
                           f"partenaire {cfg['company_partner']}"))
        if cfg.get("company_address"):
            ax.ensure_address(M["partner"], {**partner, "name": cfg["company_partner"]}, cfg["company_address"])
            ax.ensure_address(M["company"], company, cfg["company_address"], partner=False)
    if "company" in only and cfg.get("printing_settings"):
        # Sans paramètres d'impression sur la société, la facture n'a pas de mise en page et sa
        # ventilation échoue (« Missing HeaderHeight, FooterHeight, AddressPositionSelect parameter(s) »).
        ps = ax.upsert_by_name("com.axelor.apps.base.db.PrintingSettings",
                               {k: v for k, v in cfg["printing_settings"].items() if not k.startswith("_")})
        full = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "version", "printingSettings"]) or {}
        if ps.get("id") and (full.get("printingSettings") or {}).get("id") == ps["id"]:
            ax.log.append(("INCHANGÉ", M["company"], "paramètres d'impression"))
        elif full.get("printingSettings") and not ax.dry_run:
            ax.log.append(("CONSERVÉ (déjà renseigné)", M["company"], "paramètres d'impression"))
        else:
            if full.get("id"):
                ax.update(M["company"], company["id"], full.get("version", 0), {"printingSettings": ref(ps) or {"id": None}})
            ax.log.append(("A RATTACHER (dry-run)" if ax.dry_run else "RATTACHÉ", M["company"],
                           f"paramètres d'impression {cfg['printing_settings']['name']}"))
    acc, _ = ax.search(M["account_config"], [{"fieldName": "company.id", "operator": "=", "value": company["id"]}],
                       limit=1)
    ax.log.append(("VÉRIFIÉ" if acc else "MANQUANTE (à faire dans l'interface)",
                   M["account_config"], cfg["company"]))

    if "payment_modes" in only:
        for pm in cfg["payment_modes"]:
            ax.upsert_by_name(M["payment_mode"], {**pm, FIELDS["pm_in_out"]: SELECT["pm_in"]})

    groups = {}
    if {"groups", "permissions", "roles", "menus", "users"} & only:
        for g in cfg["groups"]:
            groups[g["code"]] = ax.upsert_by_name(M["group"], dict(g), name_field="code")

    if "permissions" in only:
        for p in cfg.get("permissions", []):
            perm = ax.upsert_by_name(M["permission"], {k: v for k, v in p.items() if k != "groups"})
            for code in p["groups"]:
                attach(ax, groups.get(code), FIELDS["group_permissions"], perm, f"{code} ← {p['name']}")
            # les groupes DLEC absents de la liste perdent la permission (retrait d'un droit = décision dans la config)
            for code in groups:
                if code not in p["groups"]:
                    detach(ax, groups.get(code), FIELDS["group_permissions"], perm, f"{code} ✕ {p['name']}")

    perms = {}
    if {"meta_permissions", "roles"} & only:
        for mp in cfg["meta_permissions"]:
            rules = [{FIELDS["rule_field"]: f, FIELDS["rule_read"]: False,
                      FIELDS["rule_write"]: False, FIELDS["rule_export"]: False} for f in mp["fields"]]
            perms[mp["name"]] = ax.upsert_by_name(
                M["meta_permission"],
                {"name": mp["name"], "object": mp["object"], FIELDS["mp_rules"]: rules},
                create_only=(FIELDS["mp_rules"],))
            missing_rules(ax, perms[mp["name"]], mp)

    if "roles" in only:
        for r in cfg["roles"]:
            wanted = [ref(perms[n]) for n in r["meta_permissions"] if ref(perms.get(n))]
            new = [n for n in r["meta_permissions"] if perms.get(n) and not perms[n].get("id")]
            if new:  # dry-run : permissions pas encore créées, donc sans id ; le rôle les recevra à l'écriture
                ax.log.append(("A RATTACHER (dry-run)", M["role"], f"{r['name']} ← {', '.join(new)}"))
            role = ax.upsert_by_name(M["role"], {
                "name": r["name"],
                FIELDS["role_meta_permissions"]: wanted,
            })
            # rattacher le rôle aux groupes concernés, sans retirer leurs autres rôles
            for code in r["groups"]:
                grp = groups.get(code)
                if not grp or not grp.get("id") or not role.get("id"):
                    ax.log.append(("A RATTACHER (dry-run)", M["group"], f"{code} ← {r['name']}"))
                    continue
                rows, _ = ax.search(M["group"], [{"fieldName": "id", "operator": "=", "value": grp["id"]}],
                                    fields=["id", "version", FIELDS["group_roles"]], limit=1)
                current = rows[0].get(FIELDS["group_roles"]) or []
                if any(x.get("id") == role["id"] for x in current):
                    ax.log.append(("DÉJÀ RATTACHÉ", M["group"], f"{code} ← {r['name']}"))
                    continue
                ax.update(M["group"], rows[0]["id"], rows[0]["version"],
                          {FIELDS["group_roles"]: [{"id": x["id"]} for x in current] + [ref(role)]})
                ax.log.append(("RATTACHÉ" if not ax.dry_run else "A RATTACHER (dry-run)",
                               M["group"], f"{code} ← {r['name']}"))

    if "menus" in only:
        # Les menus d'Axelor sont réservés au rôle Admin : on ajoute un rôle DLEC par domaine
        # au menu racine et à tous ses sous-menus, puis on donne ce rôle aux groupes concernés.
        menus, _ = ax.search(M["menu"], fields=["id", "version", "name", "parent", "roles"], limit=5000)
        children = {}
        for m in menus:
            if m.get("parent"):
                children.setdefault(m["parent"]["id"], []).append(m)
        by_name = {m["name"]: m for m in menus}
        for mr in cfg.get("menu_roles", []):
            role = ax.upsert_by_name(M["role"], {"name": mr["name"]})
            for code in mr["groups"]:
                attach(ax, groups.get(code), FIELDS["group_roles"], role, f"{code} ← {mr['name']}")
            todo, seen = [by_name[n] for n in mr["menus"] if n in by_name], set()
            missing = [n for n in mr["menus"] if n not in by_name]
            if missing:
                raise AxelorError(f"Menus introuvables : {missing}")
            added = present = 0
            while todo:
                m = todo.pop()
                if m["id"] in seen:
                    continue
                seen.add(m["id"])
                todo.extend(children.get(m["id"], []))
                current = m.get("roles") or []
                if role.get("id") and any(r.get("id") == role["id"] for r in current):
                    present += 1
                    continue
                added += 1
                if role.get("id"):
                    ax.update(M["menu"], m["id"], m["version"],
                              {"roles": [{"id": r["id"]} for r in current] + [{"id": role["id"]}]})
            label = "INCHANGÉ" if not added else ("A OUVRIR (dry-run)" if ax.dry_run else "OUVERT")
            ax.log.append((f"{label} : {added} menu(s), déjà ouverts : {present}", M["menu"],
                           f"{mr['name']} ({', '.join(mr['menus'])})"))

    if "users" in only:
        pwd = os.environ.get("DEFAULT_USER_PASSWORD")
        if not pwd:
            raise SystemExit("DEFAULT_USER_PASSWORD manquant dans .env (mot de passe provisoire des nouveaux comptes).")
        # Langue de l'interface : celle de la fiche utilisateur (Localisation, ex. fr_FR). Sans elle, Axelor prend
        # application.locale du serveur (en). « language » est la valeur que pose l'onchange du formulaire.
        loc_code = cfg.get("user_localization")
        loc = None
        if loc_code:
            loc = ax.find_one(M["localization"], "code", loc_code, fields=["id", "code"])
            if not loc:
                raise AxelorError(f"Localisation « {loc_code} » introuvable (application Base installée ?)")
        lang = {"localization": ref(loc), "language": loc_code.replace("_", "-").lower()} if loc else {}
        for u in cfg["users"]:
            data = {
                "code": u["code"],
                "name": u["name"],
                FIELDS["user_group"]: ref(groups.get(u["group"])),
                FIELDS["user_active_company"]: ref(company),
                "blocked": bool(u.get("blocked", False)),  # Axelor bloque par défaut un compte créé par l'API
                **lang,
            }
            if u.get("email"):
                data["email"] = u["email"]
            data = {k: v for k, v in data.items() if v is not None}
            # 1) compte déjà au bon identifiant ; 2) sinon compte créé à la main, retrouvé par son ancien nom
            existing = ax.find_one(M["user"], "code", u["code"], fields=["id", "version", "code", "name"])
            if not existing and u.get("previous_name"):
                existing = ax.find_one(M["user"], "name", u["previous_name"], fields=["id", "version", "code", "name"])
                if existing:
                    ax.log.append((f"REPRIS (ancien identifiant {existing.get('code')})", M["user"], u["code"]))
            if existing:
                # mise à jour sans toucher au mot de passe
                rows, _ = ax.search(M["user"], [{"fieldName": "id", "operator": "=", "value": existing["id"]}],
                                    fields=["id", "version"] + list(data), limit=1)
                old = rows[0]
                diff = {k: v for k, v in data.items() if not _same(old.get(k), v)}
                if diff:
                    ax.update(M["user"], old["id"], old["version"], diff)
                    label = "A METTRE À JOUR (dry-run)" if ax.dry_run else "MIS À JOUR"
                    ax.log.append((f"{label} [{', '.join(diff)}]", M["user"], u["code"]))
                else:
                    ax.log.append(("INCHANGÉ", M["user"], u["code"]))
            else:
                # compte de test dont le mot de passe est déjà dans .env (VENDEUR2_PASSWORD pour vendeur2,
                # VENDEUR2_DEMO_PASSWORD pour vendeur2.demo) : posé tel quel, sans changement obligatoire
                known = os.environ.get(re.sub(r"[^A-Z0-9]", "_", u["code"].upper()) + "_PASSWORD")
                ax.create(M["user"], {**data, "password": known or pwd, FIELDS["user_force_pwd"]: not known})
                ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉ", M["user"],
                               u["code"] + (" (mot de passe de .env)" if known else "")))

        if lang:  # l'administrateur aussi, pour que tout l'écran soit dans la langue de DLEC
            adm = ax.find_one(M["user"], "code", "admin", fields=["id", "version", "localization", "language"])
            diff = {k: v for k, v in lang.items() if adm and not _same(adm.get(k), v)}
            if diff:
                ax.update(M["user"], adm["id"], adm["version"], diff)
                ax.log.append(("A METTRE À JOUR (dry-run)" if ax.dry_run else "MIS À JOUR", M["user"],
                               f"admin [{', '.join(diff)}]"))
            elif adm:
                ax.log.append(("INCHANGÉ", M["user"], "admin (langue)"))

    if "email_account" in only:
        ea = cfg.get("email_account")
        host, user = os.environ.get("SMTP_HOST"), os.environ.get("SMTP_USER")
        if not ea:
            pass
        elif not (host and user and os.environ.get("SMTP_PASSWORD")):
            ax.log.append(("IGNORÉ : SMTP_HOST/SMTP_USER/SMTP_PASSWORD absents de .env", M["email_account"], ea["name"]))
        else:
            ax.upsert_by_name(M["email_account"], {
                **ea,
                "host": host,
                "port": int(os.environ.get("SMTP_PORT", "587")),
                "login": user,
                "password": os.environ["SMTP_PASSWORD"],
                "fromAddress": os.environ.get("SMTP_FROM", user),
            }, create_only=("password",))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--config", default="config/config_dlec.json")
    ap.add_argument("--only", default=",".join(ALL))
    args = ap.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    ax = Axelor(dry_run=not args.apply)
    error = None
    try:
        setup(ax, cfg, set(args.only.split(",")))
    except AxelorError as e:
        error = str(e)

    os.makedirs("reports", exist_ok=True)
    mode = "APPLY" if args.apply else "DRY-RUN"
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}"
    lines = [f"# Mise en place de la société — {mode} — {stamp}", ""]
    lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
    if error:
        lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]
    path = f"reports/setup_{mode.lower()}_{stamp}.md"
    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
