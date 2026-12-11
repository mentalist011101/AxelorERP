#!/usr/bin/env python3
"""Console d'administration DLEC : met en place toute la société Axelor, étape par étape.

Pour chaque étape : simulation (dry-run) → résumé → confirmation → écriture → vérification.
Une sauvegarde de la base est faite avant la première écriture.

  python dlec_setup.py               # menu interactif
  python dlec_setup.py --all         # enchaîne toutes les étapes, avec confirmation à chacune
  python dlec_setup.py --all --yes   # sans confirmation (sauvegarde quand même)
  python dlec_setup.py --status      # état de la société, aucune écriture

Sans Python dans le Codespace, depuis la racine du dépôt :
  bash scripts/backup.sh && cd axelor_scripts && docker run --rm -it --network host \
    -u $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/w -w /w python:3.12-slim \
    sh -c "pip install -q --user -r requirements.txt >/dev/null 2>&1; python dlec_setup.py --all --backup-done"

La clé API est lue dans .env ; si elle manque, elle est demandée sans être affichée
et n'est jamais écrite sur le disque.
"""
import argparse
import getpass
import os
import re
import subprocess
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PY = sys.executable

def steps(profil="dlec"):
    """Étapes de l'installation pour un profil : config/config_<profil>.json,
    data/reference_<profil>.json et data/stock_initial_<profil>.json."""
    cfg = ["--config", f"config/config_{profil}.json"]
    return [
        # base neuve : rien ne marche sans les applications (Ventes, Achats, Stock, Comptabilité…)
        ("applications", "Applications Axelor (Ventes, Achats, Stock, Supply chain, Facturation, Comptabilité)",
         ["00_install_apps.py", *cfg]),
        ("societe", "Société, modes de paiement, groupes, droits, menus, utilisateurs", ["04_setup_company.py", *cfg]),
        # le plan comptable avant les partenaires : sur une société neuve, Axelor refuse de créer un
        # client tant que la configuration comptable n'a pas de compte client (411)
        ("plan", "Plan comptable SYSCOHADA (taxes, journaux, comptes par défaut)",
         ["06_accounting.py", "--only", "chart", *cfg]),
        ("referentiel", "Unités, catégories, emplacements, partenaires, articles, motifs d'annulation",
         ["01_seed_reference.py", "--data", f"data/reference_{profil}.json"]),
        ("modules", "Configurations Ventes, Achats, Stock, Supply chain", ["05_module_configs.py", *cfg]),
        ("familles", "Familles comptables et affectation aux articles", ["06_accounting.py", "--only", "families", *cfg]),
        ("stock", "Stock initial (inventaires en brouillon)",
         ["02_stock_initial.py", "--data", f"data/stock_initial_{profil}.json"]),
    ]


STEPS = steps()

C = {"b": "\033[1m", "g": "\033[32m", "y": "\033[33m", "r": "\033[31m", "c": "\033[36m", "0": "\033[0m"}
if not sys.stdout.isatty():
    C = {k: "" for k in C}


def banner():
    print(f"""{C['c']}{C['b']}
  ╔══════════════════════════════════════════════╗
  ║   DLEC COMPANY · mise en place d'Axelor      ║
  ╚══════════════════════════════════════════════╝{C['0']}""")


def load_env():
    try:
        from dotenv import load_dotenv
        load_dotenv(os.path.join(HERE, ".env"))
        load_dotenv(os.path.join(ROOT, ".env"))
    except ImportError:
        pass
    if not os.environ.get("AXELOR_URL"):
        os.environ["AXELOR_URL"] = input("URL d'Axelor [http://localhost:8080] : ").strip() or "http://localhost:8080"
    if not os.environ.get("AXELOR_API_KEY"):
        os.environ["AXELOR_API_KEY"] = getpass.getpass("Clé API administrateur (non affichée) : ").strip()


def check_connection():
    sys.path.insert(0, HERE)
    from axelor_api import Axelor, AxelorError
    try:
        ax = Axelor()
        rows, total = ax.search("com.axelor.apps.base.db.Company", fields=["id", "name"], limit=20)
        if ax._lock:
            ax._lock.close()  # libère le verrou : chaque étape le reprend dans son propre processus
    except (AxelorError, Exception) as e:  # noqa: BLE001 — message lisible pour l'administrateur
        print(f"{C['r']}Connexion impossible : {str(e)[:300]}{C['0']}")
        sys.exit(1)
    names = ", ".join(r.get("name", "?") for r in rows)
    print(f"{C['g']}Connecté à {os.environ['AXELOR_URL']}{C['0']} — sociétés : {names or 'aucune'}")


def run(script_args, apply):
    cmd = [PY, os.path.join(HERE, script_args[0]), *script_args[1:]] + (["--apply"] if apply else [])
    p = subprocess.run(cmd, cwd=HERE, capture_output=True, text=True)
    out = p.stdout + p.stderr
    actions = Counter()
    for line in out.splitlines():
        if line.startswith("- "):
            actions[re.split(r" [·\[]", line[2:], maxsplit=1)[0].strip()] += 1
    error = "## ERREUR" in out or p.returncode != 0
    report = next((l.split(":", 1)[1].strip() for l in out.splitlines() if l.startswith("Rapport")), None)
    return actions, error, out, report


def show(actions, error, out, report):
    for action, n in sorted(actions.items(), key=lambda x: -x[1]):
        color = C["y"] if ("CRÉ" in action or "JOUR" in action or "ENVOY" in action or "RATTACH" in action
                           or "AFFECT" in action or "LANC" in action) else C["0"]
        print(f"     {color}{n:4d} × {action}{C['0']}")
    if error:
        tail = out.split("## ERREUR", 1)[-1].strip() if "## ERREUR" in out else out.strip()[-1500:]
        print(f"{C['r']}     ERREUR :\n{tail[:1500]}{C['0']}")
    if report:
        print(f"     rapport : {report}")


def pending(actions):
    return sum(n for a, n in actions.items() if "dry-run" in a.lower() or "ARRÊT" in a)


def backup(state):
    if state.get("backup_done"):
        return True
    script = os.path.join(ROOT, "scripts", "backup.sh")
    print(f"\n{C['b']}Sauvegarde de la base avant écriture…{C['0']}")
    if not os.path.exists(script) or subprocess.run(["bash", script], cwd=ROOT).returncode != 0:
        print(f"{C['r']}Sauvegarde impossible.{C['0']}")
        if input("Continuer sans sauvegarde ? (tapez OUI) : ").strip() != "OUI":
            return False
    state["backup_done"] = True
    return True


def do_step(step, state, yes=False):
    key, label, args = step
    print(f"\n{C['b']}▶ {key} — {label}{C['0']}")
    print("   simulation…")
    actions, error, out, report = run(args, apply=False)
    show(actions, error, out, report)
    if error:
        return False
    if not pending(actions):
        print(f"   {C['g']}✓ déjà en place{C['0']}")
        return True
    if not yes:
        ans = input(f"   Appliquer ces changements ? [o]ui / [n]on / [s]auter : ").strip().lower()
        if ans.startswith("s"):
            return True
        if not ans.startswith("o"):
            return False
    if not backup(state):
        return False
    print("   écriture…")
    actions, error, out, report = run(args, apply=True)
    show(actions, error, out, report)
    if error:
        return False
    # Vérification : relancer la simulation ; une étape bien appliquée n'a plus rien à faire.
    actions, error, _, _ = run(args, apply=False)
    left = pending(actions)
    if key == "societe" and left:  # la société vient d'être créée : un second passage règle le reste
        print("   société créée, second passage…")
        actions, error, out, report = run(args, apply=True)
        show(actions, error, out, report)
        actions, error, _, _ = run(args, apply=False)
        left = pending(actions)
    print(f"   {C['g'] if not left else C['y']}{'✓ vérifié' if not left else f'{left} changement(s) restant(s)'}{C['0']}")
    return not error


def status():
    for key, label, args in STEPS:
        actions, error, out, _ = run(args, apply=False)
        state = (f"{C['r']}erreur" if error else
                 f"{C['y']}{pending(actions)} à faire" if pending(actions) else f"{C['g']}en place")
        print(f"  {key:12s} {state}{C['0']}  — {label}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--yes", action="store_true")
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--profil", default="dlec", help="profil de société (fichiers config_<profil>.json, …)")
    ap.add_argument("--backup-done", action="store_true",
                    help="la sauvegarde vient d'être faite (par ex. avant de lancer la console dans un conteneur)")
    args = ap.parse_args()

    banner()
    load_env()
    check_connection()
    state = {"backup_done": args.backup_done}
    global STEPS
    STEPS = steps(args.profil)

    if args.status:
        return status()
    if args.all:
        for step in STEPS:
            if not do_step(step, state, yes=args.yes):
                print(f"\n{C['r']}Arrêt à l'étape « {step[0]} ».{C['0']} Corriger puis relancer : "
                      "les étapes déjà faites seront reconnues.")
                sys.exit(1)
        print(f"\n{C['g']}{C['b']}Tout est en place.{C['0']} Reste à valider les inventaires de départ : "
              "outil valider_inventaires du chatbot (compte admin), voir INSTALLATION.md.")
        return

    while True:
        print(f"\n{C['b']}Menu{C['0']}")
        print("  0. Tout mettre en place (dans l'ordre)")
        for i, (key, label, _) in enumerate(STEPS, 1):
            print(f"  {i}. {key:12s} {label}")
        print("  e. État de la société")
        print("  q. Quitter")
        choice = input("> ").strip().lower()
        if choice == "q":
            return
        if choice == "e":
            status()
        elif choice == "0":
            for step in STEPS:
                if not do_step(step, state):
                    print(f"{C['r']}Arrêt à l'étape « {step[0]} ».{C['0']}")
                    break
        elif choice.isdigit() and 1 <= int(choice) <= len(STEPS):
            do_step(STEPS[int(choice) - 1], state)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrompu.")
