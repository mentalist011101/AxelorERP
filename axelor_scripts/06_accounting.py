"""Lot 1 ter — comptabilité SYSCOHADA de la société, sans passer par l'interface.

Étape « chart » (ce que fait le bouton d'import de la configuration comptable) :
  1. crée la configuration comptable de la société si elle manque ;
  2. envoie accounting/SYSCOHADA_DLEC.zip et crée le modèle de plan comptable (AccountingConfigTemplate) ;
  3. rattache ce modèle à la configuration comptable, en import complet (plan, taxes, journaux,
     modes de paiement, comptes par défaut de la société) ;
  4. lance l'action Axelor « action-method-account-config-install-chart » ;
  5. compte les comptes, taxes et journaux créés.
  Si la société a déjà des comptes, l'étape est sautée (Axelor refuserait un second import).
  6. crée les exercices comptables de config → accounting.fiscal_years et leurs périodes, comme le
     bouton « Générer les périodes » (action-year-method-generate-periods) : sans période ouverte,
     aucune facture ne se comptabilise (« No period found … for the company »).

Étape « families » :
  crée les familles comptables (Marchandises 701/601, Services 706/605, TVA 19,25 %),
  leur règle comptable pour la société, puis affecte une famille à chaque article
  (préfixe de code SRV- → Services, le reste → Marchandises).

Usage :
  python 06_accounting.py --discover            # état actuel, aucune écriture
  python 06_accounting.py                       # dry-run
  python 06_accounting.py --apply               # écrit (sauvegarde avant)
  python 06_accounting.py --apply --only families
"""
import argparse
import json
import os
from datetime import datetime

from axelor_api import Axelor, AxelorError, _same, ref

M = {
    "company": "com.axelor.apps.base.db.Company",
    "account_config": "com.axelor.apps.account.db.AccountConfig",
    "template": "com.axelor.apps.account.db.AccountingConfigTemplate",
    "account": "com.axelor.apps.account.db.Account",
    "tax": "com.axelor.apps.account.db.Tax",
    "journal": "com.axelor.apps.account.db.Journal",
    "family": "com.axelor.apps.base.db.ProductFamily",
    "acc_mgmt": "com.axelor.apps.account.db.AccountManagement",
    "product": "com.axelor.apps.base.db.Product",
    "year": "com.axelor.apps.base.db.Year",
    "period": "com.axelor.apps.base.db.Period",
}
INSTALL_ACTION = "action-method-account-config-install-chart"
TYPE_PRODUCT = 1  # AccountManagement.typeSelect : 1 article, 2 taxe, 3 paiement
HERE = os.path.dirname(os.path.abspath(__file__))


def by_company(ax, model, cid, extra=None, fields=None, limit=1):
    crit = [{"fieldName": "company.id", "operator": "=", "value": cid}] + (extra or [])
    return ax.search(model, crit, fields=fields or ["id", "version"], limit=limit)


def counts(ax, cid):
    return {k: by_company(ax, M[k], cid)[1] or 0 for k in ("account", "journal")} | \
           {"tax": ax.search(M["tax"], limit=1)[1] or 0}


def install_chart(ax, cfg, company):
    cid, acc = company["id"], cfg["accounting"]
    tpl_cfg = acc["template"]

    before = counts(ax, cid)
    ax.log.append(("ÉTAT AVANT", "Comptes/journaux/taxes", json.dumps(before)))
    if before["account"] > 0:
        ax.log.append(("SAUTÉ (plan déjà importé pour la société)", M["account"], str(before["account"])))
        return

    rows, _ = by_company(ax, M["account_config"], cid,
                         fields=["id", "version", "hasChartImported", "accountingConfigTemplate"])
    if rows:
        conf = rows[0]
        ax.log.append(("EXISTE", M["account_config"], company["name"]))
    else:
        conf = ax.create(M["account_config"], {"company": {"id": cid}})
        ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE", M["account_config"], company["name"]))

    tpl = ax.find_one(M["template"], "code", tpl_cfg["code"], fields=["id", "version", "code", "metaFile"])
    if tpl and tpl.get("metaFile"):
        ax.log.append(("EXISTE", M["template"], tpl_cfg["code"]))
    else:
        zip_path = os.path.join(HERE, tpl_cfg["zip"])
        if not os.path.exists(zip_path):
            raise AxelorError(f"Fichier introuvable : {zip_path}")
        meta = ax.upload_file(zip_path)
        ax.log.append(("A ENVOYER (dry-run)" if ax.dry_run else f"ENVOYÉ (MetaFile #{meta['id']})",
                       "MetaFile", os.path.basename(zip_path)))
        data = {"code": tpl_cfg["code"], "name": tpl_cfg["name"], "countryCode": tpl_cfg["countryCode"],
                "metaFile": ref(meta) or {"id": None}}
        if tpl:
            tpl = ax.update(M["template"], tpl["id"], tpl["version"], {"metaFile": data["metaFile"]})
        else:
            tpl = ax.create(M["template"], data)
        ax.log.append(("A ENREGISTRER (dry-run)" if ax.dry_run else "ENREGISTRÉ", M["template"], tpl_cfg["code"]))

    if not ax.dry_run:
        conf = ax.update(M["account_config"], conf["id"], conf["version"], {
            "accountingConfigTemplate": ref(tpl),
            "isImportAccountChartOnly": False,  # import complet : plan + taxes + journaux + configuration
        })
    ax.log.append(("A RATTACHER (dry-run)" if ax.dry_run else "RATTACHÉ", M["account_config"],
                   f"modèle {tpl_cfg['code']}, import complet"))

    result = ax.action(INSTALL_ACTION, M["account_config"], {"id": conf.get("id")})
    infos = [it.get("info") or it.get("flash") or it.get("notify") for it in result if isinstance(it, dict)]
    ax.log.append(("A LANCER (dry-run)" if ax.dry_run else "LANCÉ", INSTALL_ACTION,
                   "; ".join(str(i) for i in infos if i) or "pas de message"))

    if not ax.dry_run:
        after = counts(ax, cid)
        ax.log.append(("ÉTAT APRÈS", "Comptes/journaux/taxes", json.dumps(after)))
        if after["account"] == 0:
            raise AxelorError("Aucun compte créé : l'import a échoué sans message. Lire les journaux du serveur "
                              "(docker compose logs app --since 10m | grep -iE 'import|error|exception').")


TYPE_PAYMENT = 3


def payment_accounts(ax, cfg, company):
    """Contrôle : une seule ligne de gestion comptable par mode de paiement et par société.

    Axelor lit la première ligne trouvée ; une ligne vide (sans journal ni compte de trésorerie),
    souvent créée à la main avec le mode de paiement, masque celle du plan SYSCOHADA et le paiement
    échoue (« You must configure a journal for the company … and a payment mode … »).
    - les lignes vides en double sont supprimées (décision de Luciano du 09/12) ;
    - s'il reste plusieurs lignes renseignées pour un même mode, le script s'arrête : à trancher à la main.
    """
    rows, _ = by_company(ax, M["acc_mgmt"], company["id"],
                         [{"fieldName": "typeSelect", "operator": "=", "value": TYPE_PAYMENT}],
                         fields=["id", "version", "paymentMode", "journal", "cashAccount", "importId"], limit=500)
    by_mode = {}
    for r in rows:
        if r.get("paymentMode"):
            by_mode.setdefault(r["paymentMode"]["id"], []).append(r)
    conflicts = []
    for lines in by_mode.values():
        code = lines[0]["paymentMode"].get("code") or lines[0]["paymentMode"].get("name")
        if len(lines) == 1:
            ax.log.append(("VÉRIFIÉ (une ligne)", M["acc_mgmt"], f"mode {code}"))
            continue
        empty = [l for l in lines if not l.get("journal") and not l.get("cashAccount")]
        filled = [l for l in lines if l not in empty]
        if filled:
            for l in empty:
                ax.delete(M["acc_mgmt"], l["id"])
                ax.log.append(("A SUPPRIMER (dry-run) ligne vide en double" if ax.dry_run else "SUPPRIMÉE (ligne vide en double)",
                               M["acc_mgmt"], f"mode {code} #{l['id']}"))
        if len(filled) > 1:
            conflicts.append(f"{code} : {len(filled)} lignes renseignées (#{', #'.join(str(l['id']) for l in filled)})")
    if conflicts:
        raise AxelorError("Plusieurs lignes de gestion comptable pour un même mode de paiement et la société "
                          f"{company['name']} — à corriger avant tout paiement : " + " ; ".join(conflicts))


def invoice_note_types(ax, cfg):
    """Types de notes de facture (codes UNTDID 4451) que la ventilation cherche par leur code
    (InvoiceNoteCreationHelper) ; absents d'une base sans données de démonstration."""
    for t in cfg["accounting"].get("invoice_note_types", []):
        ax.upsert_by_name("com.axelor.apps.account.db.InvoiceNoteType", {"code": t["code"], "name": t["name"]},
                          name_field="code")


def find_account(ax, cid, code):
    rows, _ = by_company(ax, M["account"], cid, [{"fieldName": "code", "operator": "=", "value": code}],
                         fields=["id", "code"])
    if not rows and not ax.dry_run:
        raise AxelorError(f"Compte {code} introuvable pour la société : l'import du plan a-t-il réussi ?")
    return ref(rows[0]) if rows else {"id": None, "_dry_run": code}


def find_tax(ax, code):
    row = ax.find_one(M["tax"], "code", code, fields=["id", "code"])
    if not row and not ax.dry_run:
        raise AxelorError(f"Taxe {code} introuvable")
    return ref(row) if row else {"id": None, "_dry_run": code}


def fiscal_years(ax, cfg, company):
    """Exercice comptable (Year, typeSelect 1) et ses périodes, pour la société."""
    for fy in cfg["accounting"].get("fiscal_years", []):
        rows, _ = by_company(ax, M["year"], company["id"],
                             [{"fieldName": "code", "operator": "=", "value": fy["code"]},
                              {"fieldName": "typeSelect", "operator": "=", "value": 1}],
                             fields=["id", "version", "name", "code", "fromDate", "toDate", "periodDurationSelect"])
        label = f"{fy['name']} ({fy['from_date']} → {fy['to_date']})"
        year = rows[0] if rows else None
        if not year:
            year = ax.create(M["year"], {
                "name": fy["name"], "code": fy["code"], "company": ref(company), "typeSelect": 1,
                "fromDate": fy["from_date"], "toDate": fy["to_date"],
                "reportedBalanceDate": fy["reported_balance_date"], "periodDurationSelect": fy["period_duration"]})
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉ", M["year"], f"{label} · {company['name']}"))
        nb = 0 if ax.dry_run and not rows else (ax.search(
            M["period"], [{"fieldName": "year.id", "operator": "=", "value": year["id"]}], limit=1)[1] or 0)
        if nb:
            ax.log.append((f"INCHANGÉ ({nb} périodes)", M["year"], f"{label} · {company['name']}"))
            continue
        if ax.dry_run:
            ax.log.append(("A GÉNÉRER (dry-run) : périodes " + fy["period_duration"], M["period"], label))
            continue
        ctx = {"id": year["id"], "version": year.get("version"), "fromDate": fy["from_date"], "toDate": fy["to_date"],
               "periodDurationSelect": fy["period_duration"], "company": ref(company), "typeSelect": 1,
               "name": fy["name"], "code": fy["code"]}
        res = ax.action("action-year-method-generate-periods", M["year"], ctx)
        periods = next((((r or {}).get("values") or {}).get("periodList") for r in res
                        if ((r or {}).get("values") or {}).get("periodList")), None)
        if not periods:
            raise AxelorError(f"Aucune période générée pour {label} : {json.dumps(res, ensure_ascii=False)[:500]}")
        keep = ("name", "code", "fromDate", "toDate", "statusSelect", "allowExpenseCreation")
        periods = [{k: v for k, v in pr.items() if k in keep} for pr in periods]
        cur = ax.search(M["year"], [{"fieldName": "id", "operator": "=", "value": year["id"]}], fields=["id", "version"])[0][0]
        ax.update(M["year"], cur["id"], cur["version"], {"periodList": periods})
        nb = ax.search(M["period"], [{"fieldName": "year.id", "operator": "=", "value": year["id"]}], limit=1)[1] or 0
        if nb != len(periods):
            raise AxelorError(f"{label} : {nb} périodes enregistrées sur {len(periods)}")
        ax.log.append((f"GÉNÉRÉES ({nb} périodes)", M["period"], f"{label} · {company['name']}"))


def families(ax, cfg, company):
    cid, acc = company["id"], cfg["accounting"]
    fam_by_code = {}
    for f in acc["families"]:
        fam = ax.upsert_by_name(M["family"], {"code": f["code"], "name": f["name"]}, name_field="code")
        fam_by_code[f["code"]] = fam
        wanted = {
            "typeSelect": TYPE_PRODUCT,
            "company": {"id": cid},
            "productFamily": ref(fam) or {"id": None},
            "saleAccount": find_account(ax, cid, f["sale_account"]),
            "purchaseAccount": find_account(ax, cid, f["purchase_account"]),
            "saleTaxSet": [find_tax(ax, f["sale_tax"])],
            "purchaseTaxSet": [find_tax(ax, f["purchase_tax"])],
        }
        label = f"{f['code']} · {company['name']}"
        rows = []
        if fam.get("id"):
            rows, _ = by_company(ax, M["acc_mgmt"], cid,
                                 [{"fieldName": "productFamily.id", "operator": "=", "value": fam["id"]}],
                                 fields=["id", "version", *wanted])
        if not rows:
            ax.create(M["acc_mgmt"], wanted)
            ax.log.append(("A CRÉER (dry-run)" if ax.dry_run else "CRÉÉE", M["acc_mgmt"], label))
            continue
        diff = {k: v for k, v in wanted.items() if not _same(rows[0].get(k), v)}
        if not diff:
            ax.log.append(("INCHANGÉE", M["acc_mgmt"], label))
        else:
            ax.update(M["acc_mgmt"], rows[0]["id"], rows[0]["version"], diff)
            ax.log.append((f"{'A METTRE À JOUR (dry-run)' if ax.dry_run else 'MISE À JOUR'} [{', '.join(diff)}]",
                           M["acc_mgmt"], label))

    rules = acc["product_family_by_prefix"]
    products, _ = ax.search(M["product"], [{"fieldName": "dtype", "operator": "=", "value": "Product"}],  # pas les ProductCompany
                            fields=["id", "version", "code", "name", "productFamily"], limit=2000)
    for p in products:
        code = p.get("code") or ""
        fam_code = next((v for k, v in rules.items() if k != "*" and code.startswith(k)), rules["*"])
        fam = fam_by_code[fam_code]
        if fam.get("id") and _same(p.get("productFamily"), ref(fam)):
            ax.log.append(("INCHANGÉ", M["product"], f"{code} → {fam_code}"))
            continue
        ax.update(M["product"], p["id"], p["version"], {"productFamily": ref(fam) or {"id": None}})
        ax.log.append(("A AFFECTER (dry-run)" if ax.dry_run else "AFFECTÉ", M["product"], f"{code} → {fam_code}"))


def discover(ax, cfg, company, out):
    cid = company["id"]
    out += [f"Société : {company['name']} (#{cid})", "", f"- {json.dumps(counts(ax, cid))}"]
    rows, _ = by_company(ax, M["account_config"], cid, fields=[
        "id", "hasChartImported", "hasAccountingConfigTemplateImported", "isImportAccountChartOnly",
        "accountingConfigTemplate"])
    out.append(f"- configuration comptable : {rows[0] if rows else 'ABSENTE'}")
    tpls, _ = ax.search(M["template"], fields=["id", "code", "name", "metaFile"], limit=50)
    out.append(f"- modèles de plan : {tpls}")
    seqs, _ = by_company(ax, "com.axelor.apps.base.db.Sequence", cid, fields=["codeSelect", "prefixe"], limit=200)
    out.append(f"- séquences de la société ({len(seqs)}) : "
               + ", ".join(f"{s.get('codeSelect')}:{s.get('prefixe')}" for s in seqs))
    fams, _ = ax.search(M["family"], fields=["id", "code", "name"], limit=50)
    out.append(f"- familles comptables : {fams}")
    for model in ("template", "acc_mgmt", "family"):
        f = ax.fields(M[model])
        data = f.get("data", f)
        names = sorted((data.get("fields") or {}).keys() if isinstance(data.get("fields"), dict)
                       else [x["name"] for x in data.get("fields", [])])
        out.append(f"- champs {M[model].rsplit('.', 1)[-1]} : {', '.join(names)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--discover", action="store_true")
    ap.add_argument("--only", default="chart,families")
    ap.add_argument("--config", default=os.path.join(HERE, "config/config_dlec.json"))
    args = ap.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    ax = Axelor(dry_run=not args.apply or args.discover)
    mode = "DISCOVER" if args.discover else ("APPLY" if args.apply else "DRY-RUN")
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}"
    lines = [f"# Comptabilité SYSCOHADA — {mode} — {stamp}", ""]
    error = None
    try:
        company = ax.find_one(M["company"], "name", cfg["company"], fields=["id", "name", "code"])
        if not company:
            raise AxelorError(f"Société « {cfg['company']} » introuvable")
        only = set(args.only.split(","))
        if args.discover:
            discover(ax, cfg, company, lines)
        else:
            if "chart" in only:
                install_chart(ax, cfg, company)
                if not (ax.dry_run and counts(ax, company["id"])["account"] == 0):
                    payment_accounts(ax, cfg, company)  # contrôle bloquant
                invoice_note_types(ax, cfg)
                fiscal_years(ax, cfg, company)
            if "families" in only:
                families(ax, cfg, company)
    except AxelorError as e:
        error = str(e)
    lines += [f"- {a} · {m.rsplit('.', 1)[-1]} · {k}" for a, m, k in ax.log]
    if error:
        lines += ["", "## ERREUR (arrêt)", "", "```", error, "```"]

    os.makedirs("reports", exist_ok=True)
    path = f"reports/accounting_{mode.lower()}_{stamp}.md"
    open(path, "w", encoding="utf-8").write("\n".join(lines))
    print("\n".join(lines))
    print(f"\nRapport : {path}")


if __name__ == "__main__":
    main()
