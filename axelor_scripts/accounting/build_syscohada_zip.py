"""Construit SYSCOHADA_DLEC.zip, modèle de plan comptable SYSCOHADA importable par Axelor 9.0.

Axelor importe un modèle de plan comptable (AccountingConfigTemplate) à partir d'une archive ZIP
qui contient les ~30 CSV décrits par l10n/chart-config.xml (jar axelor-account). On part donc de
la structure du modèle France (source/FRA_PCG.zip), dont on garde exactement les colonnes, et on
remplace le contenu :
- comptes : plan SYSCOHADA révisé (source/plan_comptable_syscohada_axelor.csv), classes 1 à 8 ;
- TVA Cameroun 19,25 % (collectée et déductible) et exonérations ;
- journaux Ventes, Avoirs, Achats, Banque, Caisse, Mobile Money, OD, À-nouveaux, avec séquences ;
- modes de paiement DLEC (Espèces, MTN MoMo, Orange Money, virements) et leurs comptes de trésorerie ;
- configuration comptable de la société (comptes 411, 401, 4452, 131/139...).
Les données propres à la France (DAS2, CFONB, positions fiscales UE, rapports PCG...) sont vidées.

Le script ne touche pas à Axelor : il écrit seulement le ZIP et vérifie les références croisées.
Usage : python build_syscohada_zip.py   (depuis ce dossier)
"""
import csv
import io
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC_FRA = HERE / "source" / "FRA_PCG.zip"
SRC_PLAN = HERE / "source" / "plan_comptable_syscohada_axelor.csv"
OUT = HERE / "SYSCOHADA_DLEC.zip"

P = "SYSC"  # préfixe des importId (évite toute collision avec un import du modèle France)

# ---------------------------------------------------------------- lecture du modèle France
fra = zipfile.ZipFile(SRC_FRA)
FILES = sorted(n for n in fra.namelist() if n.endswith(".csv"))


def read_fra(name):
    rows = list(csv.reader(io.StringIO(fra.read(name).decode("utf-8")), delimiter=";"))
    return rows[0], [dict(zip(rows[0], r + [""] * (len(rows[0]) - len(r)))) for r in rows[1:]]


HEADERS = {}
FRA = {}
for n in FILES:
    HEADERS[n], FRA[n] = read_fra(n)

OUTPUT = {n: [] for n in FILES}  # n -> liste de dicts ; vide = fichier avec en-tête seul


def row(fname, base=None, **values):
    r = {h: "" for h in HEADERS[fname]}
    if base:
        r.update({k: v for k, v in base.items() if k in r})
    for k, v in values.items():
        if k not in r:
            sys.exit(f"Colonne inconnue {k} dans {fname}")
        r[k] = "" if v is None else str(v)
    OUTPUT[fname].append(r)
    return r


def fra_row(name, key, value):
    return next(r for r in FRA[name] if r[key] == value)


# ---------------------------------------------------------------- types de comptes
# Mêmes types techniques que le modèle France (FRA_PCGnnn -> SYSCnnn)
TYPES = {
    "view": ("0", "Vues"), "immobilisation": ("110", "Immobilisations"), "currentAsset": ("120", "Stocks et actif courant"),
    "cash": ("130", "Trésorerie"), "receivable": ("140", "Clients"), "asset": ("200", "Actif"),
    "equity": ("210", "Capitaux propres"), "provision": ("220", "Provisions"), "debt": ("230", "Dettes"),
    "payable": ("240", "Fournisseurs"), "tax": ("250", "Taxes"), "income": ("1000", "Produits"),
    "charge": ("2000", "Charges"),
}
for tech, (num, name) in TYPES.items():
    base = fra_row("account_accountType.csv", "importId", f"FRA_PCG{num}")
    row("account_accountType.csv", base, importId=P + num, name=name)


def type_id(tech):
    return P + TYPES[tech][0]


def remap_types(value):
    """FRA_PCG140|FRA_PCG250 -> SYSC140|SYSC250 (types absents ignorés)."""
    out = []
    for v in value.split("|"):
        num = v.replace("FRA_PCG", "")
        if any(num == t[0] for t in TYPES.values()):
            out.append(P + num)
    return "|".join(out)


# ---------------------------------------------------------------- plan de comptes
plan = list(csv.DictReader(open(SRC_PLAN, encoding="utf-8-sig"), delimiter=";"))
CLASSES = {"1": "Comptes de ressources durables", "2": "Comptes d'actif immobilisé", "3": "Comptes de stocks",
           "4": "Comptes de tiers", "5": "Comptes de trésorerie", "6": "Comptes de charges des activités ordinaires",
           "7": "Comptes de produits des activités ordinaires", "8": "Comptes des autres charges et des autres produits (HAO)"}


def technical_type(r):
    code, t = r["code"], r["accountType.name"]
    if len(code) == 2:
        return "view"
    if t == "Expense": return "charge"
    if t == "Income": return "income"
    if t == "Equity": return "equity"
    if t == "Liquidity": return "cash"
    if t == "Receivable": return "receivable"
    if t == "Payable": return "payable"
    if code.startswith("44"): return "tax"
    if t == "Asset":
        return {"2": "immobilisation", "3": "currentAsset"}.get(code[0], "asset")
    if t == "Liability":
        return "provision" if code.startswith("19") else "debt"
    sys.exit(f"Type inconnu {t} pour {code}")


# Ligne France modèle pour chaque type technique (drapeaux : position, TVA sur écriture, analytique...)
TEMPLATE_ACCOUNT = {}
for r in FRA["account_account.csv"]:
    tid = r["accountType.importId"].replace("FRA_PCG", "")
    tech = next((k for k, (num, _) in TYPES.items() if num == tid), None)
    if tech and tech not in TEMPLATE_ACCOUNT and (tech == "view" or len(r["code"]) == 6):
        TEMPLATE_ACCOUNT[tech] = r
KEEP_FROM_TEMPLATE = {"isRegulatoryAccount", "commonPosition", "isTaxAuthorizedOnMoveLine", "isTaxRequiredOnMoveLine",
                      "vatSystemSelect", "isRetrievedOnPaymentSession", "manageCutOffPeriod",
                      "hasAutomaticApplicationAccountingDate", "analyticDistributionAuthorized",
                      "analyticDistributionRequiredOnInvoiceLines", "analyticDistributionRequiredOnMoveLines",
                      "statusSelect"}
A = "account_account.csv"


def common_position(r, tech):
    """Sens normal du solde (sélection Axelor : 0 aucun, 1 crédit, 2 débit), d'après la nature SYSCOHADA."""
    if tech in ("view", "cash"):
        return "0"
    t, name = r["accountType.name"], r["name"].lower()
    if t == "Equity" and ("débiteur" in name or "perte" in name or r["code"].startswith("109")):
        return "2"
    return "2" if t in ("Asset", "Receivable", "Expense") else "1"


def account(code, parent, name, tech, reconcile="false", partner=False, position="0"):
    base = {k: v for k, v in TEMPLATE_ACCOUNT[tech].items() if k in KEEP_FROM_TEMPLATE}
    return row(A, base, code=code, parent_code=parent, name=name, **{"accountType.importId": type_id(tech)},
               reconcileOk=reconcile, useForPartnerBalance="true" if partner else "", commonPosition=position,
               compatibleAccounts="", defaultTaxSet="", **{"serviceType.code": ""})


account("0", "", "Plan comptable SYSCOHADA révisé", "view")
for c, label in CLASSES.items():
    account(c, "0", f"Classe {c} - {label}", "view")
for r in plan:
    tech = technical_type(r)
    parent = r["parentAccount.code"] or r["code"][0]
    account(r["code"], parent, r["name"], tech, reconcile=r["reconcileOk"] or "false",
            partner=tech in ("receivable", "payable"), position=common_position(r, tech))
CODES = {r["code"] for r in OUTPUT[A]}

# ---------------------------------------------------------------- TVA (Cameroun)
row("account_taxType.csv", FRA["account_taxType.csv"][0], importId=P + "1")
TAXES = [  # code, nom, taux, sens
    ("TVA_V_1925", "TVA collectée 19,25 %", "19.25", "V"),
    ("TVA_V_EXO", "TVA exonérée (ventes)", "0", "V"),
    ("TVA_A_1925", "TVA déductible 19,25 %", "19.25", "A"),
    ("TVA_A_EXO", "TVA exonérée (achats)", "0", "A"),
]
TAX_CODES = {t[0] for t in TAXES}
fra_sale_am = fra_row("account_accountManagement.csv", "tax_code", "N_C")
fra_purch_am = fra_row("account_accountManagement.csv", "tax_code", "N_D")
for i, (code, name, rate, way) in enumerate(TAXES, 1):
    row("account_tax.csv", importId=f"{P}{i}", code=code, name=name, _activeTaxLine=f"{P}{i}", taxType_importId=P + "1")
    row("account_taxLine.csv", importId=f"{P}{i}", tax_code=code, startDate="2000-01-01", value=rate)
    if way == "V":  # TVA collectée -> 4431 TVA facturée sur ventes
        row("account_accountManagement.csv", fra_sale_am, importId=f"{P}T{i}", tax_code=code, saleTaxSet=code,
            saleAccount_code="4431", saleTaxVatSystem1Account_code="4431", saleTaxVatSystem2Account_code="4431",
            saleVatRegulationAccount_code="")
    else:  # TVA déductible -> 4452 sur achats, 4451 sur immobilisations
        row("account_accountManagement.csv", fra_purch_am, importId=f"{P}T{i}", tax_code=code, purchaseTaxSet=code,
            purchaseAccount_code="4452", purchaseTaxVatSystem1Account_code="4452",
            purchaseTaxVatSystem2Account_code="4452", purchFixedAssetsAccount_code="4451",
            purchFixedAssetsTaxVatSystem1Account_code="4451", purchFixedAssetsTaxVatSystem2Account_code="4451",
            purchVatRegulationAccount_code="")

# ---------------------------------------------------------------- séquences
SEQ = "base_sequence.csv"
for r in FRA[SEQ]:
    if r["importId"] == "8200":  # doublon de 7000 (même code et même préfixe PRLFAC)
        continue
    row(SEQ, r)
fra_move_seq = fra_row(SEQ, "importId", "2040")
fra_pay_seq = fra_row(SEQ, "importId", "6150")
row(SEQ, fra_move_seq, importId="2050", name="Ecriture caisse", prefixe="CAI%YY")
row(SEQ, fra_move_seq, importId="2060", name="Ecriture mobile money", prefixe="MOB%YY")
row(SEQ, fra_pay_seq, importId="6170", name="N° de paiement enc. MTN MoMo", prefixe="ENCMTN%YY")
row(SEQ, fra_pay_seq, importId="6180", name="N° de paiement enc. Orange Money", prefixe="ENCOM%YY")
# Séquences de gestion propres à la société (importId 16000+ : hors des numéros du modèle France) (sans elles : devis, commandes, inventaires et
# bons de livraison ne peuvent pas être numérotés). Elles passent par le même import, qui crée
# aussi leur version annuelle (ImportSequence.importSequence).
for imp, code, name, prefix in [
        ("16000", "saleOrder", "Devis et commandes clients", "DV%YY"),
        ("16010", "purchaseOrder", "Commandes fournisseurs", "CF%YY"),
        ("16020", "inventory", "Inventaires", "INV%YY"),
        ("16030", "intStockMove", "Mouvements internes", "MI%YY"),
        ("16040", "outStockMove", "Bons de livraison", "BL%YY"),
        ("16050", "inStockMove", "Bons de réception", "BR%YY")]:
    row(SEQ, fra_move_seq, importId=imp, codeSelect=code, name=name, prefixe=prefix)
SEQ_IDS = {r["importId"] for r in OUTPUT[SEQ]}

# ---------------------------------------------------------------- journaux
for r in FRA["account_journalType.csv"]:
    row("account_journalType.csv", r, importId=r["importId"].replace("FRA_PCG", P))
J = "account_journal.csv"
for r in FRA[J]:
    row(J, r, importId=r["importId"].replace("FRA_PCG", P), validAccountTypes=remap_types(r["validAccountTypes"]),
        validAccounts="")
bnq = fra_row(J, "code", "BNQ")
row(J, bnq, importId=P + "60", code="CAI", name="Caisse", sequence_importId="2050",
    validAccountTypes=remap_types(bnq["validAccountTypes"]), validAccounts="")
row(J, bnq, importId=P + "70", code="MOB", name="Mobile Money", sequence_importId="2060",
    validAccountTypes=remap_types(bnq["validAccountTypes"]), validAccounts="")
JOURNALS = {r["code"] for r in OUTPUT[J]}

# ---------------------------------------------------------------- modes de paiement et trésorerie
PM = "account_paymentMode.csv"
fra_pm = {r["code"]: r for r in FRA[PM]}
row(PM, fra_pm["ENC_ESP"], importId="160", code="ESPECES", name="Espèces")
row(PM, fra_pm["ENC_OTH"], importId="171", code="MTN MOMO", name="MTN MoMo", typeSelect="5")
row(PM, fra_pm["ENC_OTH"], importId="172", code="ORANGE MONEY", name="Orange Money", typeSelect="5")
row(PM, fra_pm["ENC_VIR"])
row(PM, fra_pm["DEC_ESP"])
row(PM, fra_pm["DEC_VIR"], generateBankOrder="false", orderTypeSelect="", bankOrderExportFolderPath="",
    **{"bankOrderFileFormat.name": ""})
PAYMENT_MODES = {r["code"] for r in OUTPUT[PM]}
fra_pay_am = fra_row("account_accountManagement.csv", "paymentMode_code", "ENC_VIR")
for i, (pm, cash, journal, seq) in enumerate([
        ("ESPECES", "571", "CAI", "6150"), ("DEC_ESP", "571", "CAI", "6240"),
        ("MTN MOMO", "551", "MOB", "6170"), ("ORANGE MONEY", "551", "MOB", "6180"),
        ("ENC_VIR", "521", "BNQ", "6100"), ("DEC_VIR", "521", "BNQ", "6200")], 1):
    row("account_accountManagement.csv", fra_pay_am, importId=f"{P}P{i}", paymentMode_code=pm, cashAccount_code=cash,
        journal_code=journal, sequence_importId=seq, interbankCodeLine_importId="",
        globalAccountingCashAccount_code="", chequeDepositJournal_code="")

# ---------------------------------------------------------------- configuration comptable de la société
row("account_accountConfig_accounts.csv", FRA["account_accountConfig_accounts.csv"][0],
    customerAccount_code="411", irrecoverableAccount_code="651", doubtfulCustomerAccount_code="416",
    advancePaymentAccount_code="4191", billOfExchReceivAccount_code="412", supplierAccount_code="401",
    supplierAdvancePaymentAccount_code="4091", employeeAccount_code="422", prepaidExpensesAccount_code="476",
    deferredIncomesAccount_code="477", forecastedInvCustAccount_code="418", forecastedInvSuppAccount_code="408",
    yearOpeningAccount_code="", yearClosureAccount_code="", resultProfitAccount_code="131",
    resultLossAccount_code="139", cashPositionVariationDebitAccount_code="585",
    cashPositionVariationCreditAccount_code="585", factorDebitAccount_code="", factorCreditAccount_code="",
    purchFinancialDiscountAccount_code="", saleFinancialDiscountAccount_code="", holdBackCustomerAccount_code="",
    holdBackSupplierAccount_code="", expenseTaxAccount_code="4452", reimbursementAccount_code="",
    profitAccount_code="758", clearanceAccountSet="411", foreignExchangeGainsAccount_code="776",
    foreignExchangeLossesAccount_code="676")
row("account_accountConfig_invoicing.csv", FRA["account_accountConfig_invoicing.csv"][0],
    invoiceClientBox="Merci pour votre confiance.", saleInvoiceLegalNote="", penaltyRateNote="",
    **{"purchFinancialDiscountTax.code": "", "saleFinancialDiscountTax.code": "",
       "invoicePrintTemplate.importId": "", "purchaseInvoicesDetailsPrintTemplate.importId": "",
       "saleInvoicesDetailsPrintTemplate.importId": ""})
row("account_accountConfig_journal.csv", FRA["account_accountConfig_journal.csv"][0])
row("account_accountConfig_misc.csv", FRA["account_accountConfig_misc.csv"][0], **{"cfonbConfig.importId": ""})
row("account_accountConfig_payments.csv", FRA["account_accountConfig_payments.csv"][0],
    **{"inPaymentMode.code": "ESPECES", "outPaymentMode.code": "DEC_VIR", "defPaymentCondition.code": "",
       "directDebitPaymentMode.code": "", "rejectionPaymentMode.code": "", "rejectPaymentScheduleTemplate.name": "",
       "standardRateTax.code": "TVA_V_1925", "irrecoverableStandardRateTax.code": "TVA_A_1925",
       "chequeDepositSlipPrintTemplate.importId": ""})

# Données génériques conservées (importId renommés)
for r in FRA["account_fixedAssetType.csv"]:
    row("account_fixedAssetType.csv", r, importId=r["importId"].replace("PCG_FRA", P + "_FAT"))
for r in FRA["account_invoiceProductStatement.csv"]:
    row("account_invoiceProductStatement.csv", r, importId=r["importId"].replace("FRA_PCG", P))
# base_template.csv : déjà vide dans le modèle France.
# Vidés (propres à la France ou dépendant de comptes PCG) : accountEquiv, fiscalPosition, taxEquiv, serviceType,
# accountingBatch, accountingReportType, accountingReportConfigLine, fixedAssetCategory, cfonbConfig, das2Activity.

# ---------------------------------------------------------------- contrôles
errors = []


def need(cond, msg):
    if not cond:
        errors.append(msg)


for r in OUTPUT[A]:
    need(r["parent_code"] == "" or r["parent_code"] in CODES, f"compte {r['code']} : parent {r['parent_code']} absent")
need(len(CODES) == len(OUTPUT[A]), "codes de compte en double")
for name, rows in OUTPUT.items():  # importId en double : l'import rejetterait la seconde ligne
    ids = [r["importId"] for r in rows if r.get("importId")]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    need(not dup, f"{name} : importId en double {dup}")
TYPE_IDS = {r["importId"] for r in OUTPUT["account_accountType.csv"]}
for r in OUTPUT[A]:
    need(r["accountType.importId"] in TYPE_IDS, f"compte {r['code']} : type absent")
for name in ("account_accountManagement.csv", "account_accountConfig_accounts.csv"):
    for r in OUTPUT[name]:
        for k, v in r.items():
            if k.endswith("Account_code") or k in ("clearanceAccountSet",):
                need(v == "" or v in CODES, f"{name} : {k} = {v} absent du plan")
for r in OUTPUT["account_accountManagement.csv"]:
    need(r["tax_code"] == "" or r["tax_code"] in TAX_CODES, f"accountManagement : taxe {r['tax_code']}")
    need(r["paymentMode_code"] == "" or r["paymentMode_code"] in PAYMENT_MODES, f"mode {r['paymentMode_code']}")
    need(r["journal_code"] == "" or r["journal_code"] in JOURNALS, f"journal {r['journal_code']}")
    need(r["sequence_importId"] == "" or r["sequence_importId"] in SEQ_IDS, f"séquence {r['sequence_importId']}")
for r in OUTPUT[J]:
    need(r["sequence_importId"] in SEQ_IDS, f"journal {r['code']} : séquence {r['sequence_importId']}")
    for t in filter(None, r["validAccountTypes"].split("|")):
        need(t in TYPE_IDS, f"journal {r['code']} : type {t}")
inv = OUTPUT["account_accountConfig_invoicing.csv"][0]
for k in ("custInvSequence_importId", "custRefSequence_importId", "suppInvSequence_importId", "suppRefSequence_importId"):
    need(inv[k] in SEQ_IDS, f"config facturation : {k} = {inv[k]}")
for k, v in OUTPUT["account_accountConfig_journal.csv"][0].items():
    if k.endswith("Journal_code"):
        need(v == "" or v in JOURNALS, f"config journaux : {k} = {v}")
pay = OUTPUT["account_accountConfig_payments.csv"][0]
for k in ("inPaymentMode.code", "outPaymentMode.code"):
    need(pay[k] in PAYMENT_MODES, f"config paiements : {k}")
for k in ("standardRateTax.code", "irrecoverableStandardRateTax.code"):
    need(pay[k] in TAX_CODES, f"config paiements : {k}")
for c in ("411", "401", "701", "601", "571", "521", "4431", "4452"):
    need(c in CODES, f"compte requis {c} absent")
for n in FILES:  # le texte « FRA_PCG » ne doit plus apparaître
    for r in OUTPUT[n]:
        need(not any("FRA_PCG" in v or "PCG_FRA" in v for v in r.values()), f"{n} : référence France restante {r}")
if errors:
    sys.exit("ERREURS :\n- " + "\n- ".join(errors))

# ---------------------------------------------------------------- écriture du ZIP (fichiers à la racine, comme FRA_PCG.zip)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for n in FILES:
        buf = io.StringIO()
        w = csv.writer(buf, delimiter=";", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
        w.writerow(HEADERS[n])
        for r in OUTPUT[n]:
            w.writerow([r[h] for h in HEADERS[n]])
        z.writestr(n, buf.getvalue().encode("utf-8"))

print(f"{OUT.name} écrit : {len(FILES)} fichiers")
for n in FILES:
    print(f"  {n:<42} {len(OUTPUT[n]):>4} ligne(s){'' if OUTPUT[n] else '  (vide : en-tête seul)'}")
