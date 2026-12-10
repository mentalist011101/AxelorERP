"""Outils d'installation (administrateur seulement) : le chatbot pilote les scripts de mise en place.

Le paramétrage (droits, plan comptable, configurations) vient toujours des fichiers versionnés
d'axelor_scripts : le chatbot reproduit une installation validée, il n'invente rien.
Garde-fous :
- réservé au groupe admin ;
- aucune écriture sans simulation montrée et confirmation (confirmer=true) ;
- une étape à la fois, et seulement si une sauvegarde de moins d'une heure existe ;
- aucune suppression.
"""
import copy
import importlib.util
import json
import os
import re
import time
import unicodedata

from .ecriture import _button, _parse_lines, _preview
from .session import AxelorError, UserSession

SCRIPTS = os.environ.get("DLEC_SCRIPTS_DIR") or os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "axelor_scripts")
BACKUPS = os.path.join(os.path.dirname(SCRIPTS), "backups")
BACKUP_MAX_AGE_S = 3600
INVENTORY = "com.axelor.apps.stock.db.Inventory"
INVENTORY_BUTTONS = [(1, "action-group-stock-inventory-plan-click", "planBtn"),
                     (2, "action-group-stock-inventory-start-click", "startBtn"),
                     (3, "action-group-stock-inventory-complete-click", "completeBtn"),
                     (4, "action-group-stock-inventory-validate-click", "validateBtn")]


def _admin(s):
    if s.role != "admin":
        raise AxelorError("Les outils d'installation sont réservés à l'administrateur.")


def _setup():
    spec = importlib.util.spec_from_file_location("dlec_setup", os.path.join(SCRIPTS, "dlec_setup.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _profil(profil):
    p = re.sub(r"[^a-z0-9_]", "", (profil or "dlec").lower())
    if not os.path.exists(os.path.join(SCRIPTS, "config", f"config_{p}.json")):
        raise AxelorError(f"Profil « {profil} » inconnu. Utilise preparer_societe pour le créer.")
    return p


def _files(p):
    return {"config": os.path.join(SCRIPTS, "config", f"config_{p}.json"),
            "reference": os.path.join(SCRIPTS, "data", f"reference_{p}.json"),
            "stock": os.path.join(SCRIPTS, "data", f"stock_initial_{p}.json")}


def _load(path):
    return json.load(open(path, encoding="utf-8"))


def _dump(path, data):
    json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def _simulate(p):
    setup = _setup()
    out = []
    for key, label, args in setup.steps(p):
        actions, error, text, report = setup.run(args, apply=False)
        todo = setup.pending(actions)
        detail = {a: n for a, n in actions.items() if "dry-run" in a.lower() or "ATTENTION" in a}
        err = text.split("## ERREUR", 1)[-1].strip()[:400] if error else None
        out.append({"etape": key, "description": label,
                    "etat": "erreur" if error else (f"{todo} changement(s) à faire" if todo else "en place"),
                    "a_faire": detail, "erreur": err})
    return out


# ------------------------------------------------------------------ 1
def etat_installation(s: UserSession, profil: str = "dlec"):
    """État de chaque étape de l'installation d'une société (simulation, aucune écriture). Admin seulement."""
    _admin(s)
    p = _profil(profil)
    return {"profil": p, "societe": _load(_files(p)["config"])["company"],
            "etapes": [{k: v for k, v in e.items() if k in ("etape", "etat", "erreur")} for e in _simulate(p)]}


# ------------------------------------------------------------------ 2
def preparer_societe(s: UserSession, nom: str, code: str, confirmer: bool = False):
    """Prépare les fichiers d'une nouvelle société à partir du modèle DLEC validé : mêmes droits, plan
    comptable et configurations ; emplacements, partenaires et comptes utilisateurs propres à la société
    (suffixés par le code). N'écrit rien dans Axelor. Admin seulement."""
    _admin(s)
    code = re.sub(r"[^A-Z0-9]", "", unicodedata.normalize("NFKD", code).upper())[:10]
    if not code:
        raise AxelorError("Code de société invalide (lettres et chiffres).")
    p = code.lower()
    files = _files(p)
    if os.path.exists(files["config"]):
        raise AxelorError(f"Le profil {p} existe déjà : utilise etat_installation profil={p}.")
    rename = {"Réserve": f"Réserve {code}", "Boutique": f"Boutique {code}",
              "DLEC - Clients": f"{code} - Clients", "DLEC - Fournisseurs": f"{code} - Fournisseurs",
              "DLEC - Inventaire": f"{code} - Inventaire"}
    if not confirmer:
        return _preview(f"Préparer la société « {nom} » (code {code}, profil {p})", [
            "Droits, plan SYSCOHADA, configurations et articles : identiques à DLEC (modèle validé)",
            f"Emplacements : {', '.join(list(rename.values())[:2])} et 3 emplacements virtuels",
            f"Partenaires et utilisateurs suffixés « {code} »",
            "Stock initial : copie de celui de DLEC, modifiable avec definir_stock_initial",
            "Aucune écriture dans Axelor à ce stade"])

    def swap(x):
        if isinstance(x, dict):
            return {k: swap(v) for k, v in x.items()}
        if isinstance(x, list):
            return [swap(v) for v in x]
        return rename.get(x, x) if isinstance(x, str) else x

    src = _files("dlec")
    cfg = swap(copy.deepcopy(_load(src["config"])))
    cfg.update({"company": nom, "company_code": code, "company_partner": nom})
    for u in cfg.get("users", []):
        u.pop("previous_name", None)
        u["code"] = f"{u['code']}.{p}"
        u["name"] = u["name"].replace("DLEC", code) if "DLEC" in u["name"] else f"{u['name']} {code}"
        u["email"] = ""
    ref = swap(copy.deepcopy(_load(src["reference"])))
    ref["company"] = nom
    for partner in ref.get("partners", []):
        partner["name"] = f"{partner['name']} {code}"
    stock = swap(copy.deepcopy(_load(src["stock"])))
    stock["company"] = nom
    for inv in stock.get("inventories", []):
        inv["description"] = inv["description"].replace("–", f"{code} –", 1)
    _dump(files["config"], cfg)
    _dump(files["reference"], ref)
    _dump(files["stock"], stock)
    return {"fait": True, "profil": p, "societe": nom, "utilisateurs": [u["code"] for u in cfg.get("users", [])],
            "suite": f"simuler_installation profil={p}"}


# ------------------------------------------------------------------ 3
def definir_stock_initial(s: UserSession, profil: str, emplacement: str, articles: str, confirmer: bool = False):
    """Fixe les quantités de départ d'un emplacement (Réserve ou Boutique) dans le fichier du profil,
    ex. articles=« VEL-001:10, GEM-001:4 ». Les articles non cités gardent leur quantité. Admin seulement."""
    _admin(s)
    p = _profil(profil)
    path = _files(p)["stock"]
    data = _load(path)
    inv = next((i for i in data["inventories"] if i["location"].lower().startswith(emplacement.strip().lower())), None)
    if not inv:
        raise AxelorError(f"Emplacement inconnu : {emplacement} ({', '.join(i['location'] for i in data['inventories'])}).")
    ref = _load(_files(p)["reference"])
    known = {c["code"] for c in ref.get("products", []) + ref.get("services", [])}
    changes = {}
    for text, qty in _parse_lines(articles):
        c = text.strip().upper()
        if c not in known:
            raise AxelorError(f"Article inconnu dans le référentiel : {text} (utilise le code, ex. VEL-001).")
        changes[c] = int(qty) if float(qty).is_integer() else qty
    if not confirmer:
        return _preview(f"Stock de départ de {inv['location']} (profil {p})",
                        [f"{c} : {inv['lines'].get(c, 0)} → {q}" for c, q in changes.items()])
    inv["lines"].update(changes)
    _dump(path, data)
    return {"fait": True, "emplacement": inv["location"], "lignes": inv["lines"],
            "remarque": "Pris en compte à l'étape « stock » (inventaires créés en brouillon)."}


# ------------------------------------------------------------------ 4
def simuler_installation(s: UserSession, profil: str = "dlec"):
    """Simule toutes les étapes et liste ce qui serait créé ou modifié, sans rien écrire. Admin seulement."""
    _admin(s)
    p = _profil(profil)
    return {"profil": p, "etapes": _simulate(p),
            "remarque": "Les étapes dépendent des précédentes : une étape peut n'afficher ses vrais changements "
                        "qu'une fois la précédente appliquée."}


def _lines(text, limit=120):
    """Lignes d'une simulation qui annoncent une écriture (avec la fiche visée), pour les montrer avant
    confirmation : c'est là qu'on vérifie qu'aucune fiche d'une autre société n'est touchée."""
    keep = [l[2:] for l in text.splitlines()
            if l.startswith("- ") and ("dry-run" in l.lower() or "ATTENTION" in l or "ARRÊT" in l)]
    return keep[:limit] + ([f"… et {len(keep) - limit} autre(s)"] if len(keep) > limit else [])


def _recent_backup():
    if not os.path.isdir(BACKUPS):
        return None
    dumps = [os.path.join(BACKUPS, f) for f in os.listdir(BACKUPS) if f.endswith(".dump")]
    if not dumps:
        return None
    last = max(dumps, key=os.path.getmtime)
    return last if time.time() - os.path.getmtime(last) < BACKUP_MAX_AGE_S else None


# ------------------------------------------------------------------ 5
def appliquer_etape(s: UserSession, profil: str, etape: str, confirmer: bool = False):
    """Applique UNE étape (societe, referentiel, modules, plan, familles, stock) après l'avoir simulée,
    puis la vérifie. Exige une sauvegarde de moins d'une heure. Admin seulement."""
    _admin(s)
    p = _profil(profil)
    setup = _setup()
    step = next((st for st in setup.steps(p) if st[0] == etape.strip().lower()), None)
    if not step:
        raise AxelorError(f"Étape inconnue : {etape}. Étapes : {', '.join(st[0] for st in setup.steps(p))}.")
    actions, error, text, _ = setup.run(step[2], apply=False)
    if error:
        raise AxelorError(f"La simulation de « {etape} » échoue : {text.split('## ERREUR', 1)[-1].strip()[:400]}")
    todo = {a: n for a, n in actions.items() if "dry-run" in a.lower()}
    if not todo:
        return {"fait": True, "etape": etape, "etat": "déjà en place"}
    # Société absente : la simulation s'arrête à sa création et ne montre pas le reste de l'étape
    # (groupes, droits, menus, utilisateurs). On crée alors la société SEULE, puis on resimule :
    # le reste demande une seconde confirmation, sur la liste complète.
    company_first = any("ARRÊT DU DRY-RUN" in a for a in actions)
    if not confirmer:
        return _preview(f"Appliquer l'étape « {etape} » ({step[1]}) pour le profil {p}"
                        + (" — 1re partie : création de la société seule" if company_first else ""),
                        _lines(text))
    backup = _recent_backup()
    if not backup:
        raise AxelorError("Aucune sauvegarde de moins d'une heure : lance d'abord « bash scripts/backup.sh » "
                          "dans le terminal, puis redemande.")
    if company_first:
        actions, error, text, report = setup.run([*step[2], "--only", "company"], apply=True)
        if error:
            raise AxelorError(f"Échec de la création de la société : {text.split('## ERREUR', 1)[-1].strip()[:400]}")
        _, error, text, _ = setup.run(step[2], apply=False)
        if error:
            raise AxelorError(f"Société créée, mais la simulation de la suite échoue : "
                              f"{text.split('## ERREUR', 1)[-1].strip()[:400]}")
        out = _preview(f"Société créée. 2e partie de l'étape « {etape} » pour le profil {p}", _lines(text))
        out["fait_jusqu_ici"] = dict(actions)
        return out
    actions, error, text, report = setup.run(step[2], apply=True)
    if error:
        raise AxelorError(f"Échec de l'étape « {etape} » : {text.split('## ERREUR', 1)[-1].strip()[:400]}")
    check, err2, _, _ = setup.run(step[2], apply=False)
    left = setup.pending(check)
    return {"fait": not err2 and not left, "etape": etape, "ecrit": dict(actions),
            "verification": "en place" if not left else f"{left} changement(s) restant(s)",
            "sauvegarde": os.path.basename(backup), "rapport": report}


# ------------------------------------------------------------------ 6
def valider_inventaires(s: UserSession, profil: str = "dlec", confirmer: bool = False):
    """Planifie, démarre, termine et valide les inventaires de départ en brouillon du profil : le stock
    entre réellement dans les emplacements. Admin seulement."""
    _admin(s)
    p = _profil(profil)
    data = _load(_files(p)["stock"])
    todo = []
    for inv in data["inventories"]:
        rows = s.search(INVENTORY, [("stockLocation.name", "=", inv["location"]), ("statusSelect", "in", [1, 2, 3, 4])],
                        ["inventorySeq", "statusSelect", "stockLocation.name"], 5)
        todo += rows
    if not todo:
        raise AxelorError("Aucun inventaire à valider : applique d'abord l'étape « stock ».")
    if not confirmer:
        return _preview("Valider les inventaires de départ : le stock entre dans les emplacements",
                        [f"{r.get('stockLocation.name')} (statut {r['statusSelect']})" for r in todo])
    done = []
    for r in todo:
        for status, action, signal in INVENTORY_BUTTONS:
            cur = s.read(INVENTORY, r["id"])
            if cur.get("statusSelect") == status:
                _button(s, INVENTORY, r["id"], action, signal)
        cur = s.read(INVENTORY, r["id"])
        done.append({"emplacement": r.get("stockLocation.name"), "numero": cur.get("inventorySeq"),
                     "valide": cur.get("statusSelect") == 5})
    return {"fait": all(d["valide"] for d in done), "inventaires": done}


OUTILS = [etat_installation, preparer_societe, definir_stock_initial, simuler_installation, appliquer_etape,
          valider_inventaires]
