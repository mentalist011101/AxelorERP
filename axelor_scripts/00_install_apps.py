"""Lot 0 — installation des applications Axelor (Ventes, Achats, Stock, Supply chain, Facturation,
Comptabilité…), comme le bouton « Installer » de Configuration des applications.

Sur une base neuve, aucune application n'est active : sans elles, ni société complète, ni plan
comptable, ni vente. Ce script installe celles de config → applications.install, dans la langue
applications.language (données d'initialisation : unités, conditions de paiement, modèles…).

Mécanique (axelor-studio 4.0.7, AppServiceImpl.installApp) : l'action
action-app-method-install-app installe d'abord, récursivement, les applications dont elle dépend
(App.dependsOnSet), charge leurs données d'initialisation, puis l'active. Installer « supplychain »
installe donc aussi base, account, invoice, crm, sale, purchase et stock.

Usage :
  python 00_install_apps.py               # dry-run : applications à installer, dépendances comprises
  python 00_install_apps.py --apply       # installe (faire une sauvegarde avant)
"""
import argparse
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError

APP = "com.axelor.studio.db.App"


def load_apps(ax):
    rows, _ = ax.search(APP, fields=["id", "version", "code", "name", "active", "languageSelect", "dependsOnSet"],
                        limit=500)
    if not rows:
        raise AxelorError("Aucune application enregistrée dans Axelor (base pas encore initialisée ?)")
    by_id = {r["id"]: r for r in rows}
    by_code = {}
    for r in rows:
        r["deps"] = [by_id[d["id"]]["code"] for d in r.get("dependsOnSet") or [] if d.get("id") in by_id]
        by_code[r["code"]] = r
    return by_code


def to_install(apps, code, seen=None):
    """Applications inactives à installer pour `code`, dépendances d'abord."""
    seen = seen if seen is not None else []
    if code not in apps:
        raise AxelorError(f"Application « {code} » inconnue (codes : {', '.join(sorted(apps))})")
    for dep in apps[code]["deps"]:
        to_install(apps, dep, seen)
    if not apps[code].get("active") and code not in seen:
        seen.append(code)
    return seen


def setup(ax, cfg):
    conf = cfg.get("applications") or {}
    wanted, language = conf.get("install", []), conf.get("language", "fr")
    apps = load_apps(ax)
    for code in wanted:
        todo = to_install(apps, code)
        if not todo:
            ax.log.append(("INCHANGÉE (déjà installée)", APP, code))
            continue
        label = "A INSTALLER (dry-run)" if ax.dry_run else "INSTALLÉE"
        app = apps[code]
        if not ax.dry_run:
            if app.get("languageSelect") != language:
                app = ax.update(APP, app["id"], app["version"], {"languageSelect": language})
            # l'action relit l'application en base (AppRepository.find(id)) : seul l'id compte
            ax.action("action-app-method-install-app", APP, {"id": app["id"], "code": code}, timeout=1800)
            apps = load_apps(ax)
            missing = [c for c in todo if not apps[c].get("active")]
            if missing:
                raise AxelorError(f"Installation de {code} incomplète : {missing} toujours inactives")
        for c in todo:
            ax.log.append((label, APP, f"{c} ({apps[c].get('name')}, langue {language})"
                           + (f" — pour {code}" if c != code else "")))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--config", default="config/config_dlec.json")
    args = ap.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    ax = Axelor(dry_run=not args.apply)
    mode = "APPLY" if args.apply else "DRY-RUN"
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}"
    lines = [f"# Applications — {mode} — {stamp}", ""]
    error = None
    try:
        setup(ax, cfg)
    except AxelorError as e:
        error = str(e)
    lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
    if error:
        lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]
    os.makedirs("reports", exist_ok=True)
    path = f"reports/apps_{mode.lower()}_{stamp}.md"
    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
