"""Test HTTP de la connexion en deux étapes (2FA) du serveur web, sans navigateur.

Lancer (serveur sur 8090) : docker run --rm --network host -v "$PWD":/r -w /r python:3.12-slim \
    sh -c 'pip -q install requests && python chatbot/web/tests/login_2fa.py [--recovery]'
Le compte de test (VENDEUR_USER) doit avoir la 2FA ; son secret TOTP et ses codes de secours sont dans
chatbot/.env (VENDEUR2_TOTP_SECRET, VENDEUR2_RECOVERY_CODES), jamais affichés.
--recovery consomme un code de secours (usage unique) et le retire de chatbot/.env."""
import os
import sys
import time

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(ROOT, "chatbot"))
from dlec_tools.totp import totp  # noqa: E402

ENV_FILE = os.path.join(ROOT, "chatbot", ".env")
ENV = {}
for f in (os.path.join(ROOT, "axelor_scripts", ".env"), ENV_FILE):
    if os.path.exists(f):
        for line in open(f, encoding="utf-8"):
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.rstrip("\n").split("=", 1)
                ENV.setdefault(k.strip(), v.strip())
BASE = os.environ.get("CHAT_URL", "http://localhost:8090")
USER = ENV.get("VENDEUR_USER", "vendeur2")
KEY = USER.upper().replace(".", "_")
PWD, SECRET = ENV[f"{KEY}_PASSWORD"], ENV[f"{KEY}_TOTP_SECRET"]
OK = []


def check(name, cond, detail=""):
    OK.append(bool(cond))
    print(f"  {'✓' if cond else '✗'} {name}{' : ' + detail if detail and not cond else ''}", flush=True)


def post(s, body):
    return s.post(f"{BASE}/api/login", json=body, timeout=120)


def step1(s):
    r = post(s, {"username": USER, "password": PWD})
    return r, (r.json() if r.headers.get("content-type", "").startswith("application/json") else {})


print(f"▶ connexion 2FA de {USER}")
s = requests.Session()
r, js = step1(s)
check("mot de passe → étape « code »", r.status_code == 200 and js.get("step") == "code" and "TOTP" in js.get("methods", []),
      f"HTTP {r.status_code} {sorted(js)}")
check("pas encore de session chatbot", "dlec_sid" not in s.cookies and s.get(f"{BASE}/api/me").status_code == 401)
check("cookie d'attente HttpOnly", any(c.name == "dlec_mfa" and c.has_nonstandard_attr("HttpOnly") for c in s.cookies))
r = post(s, {"code": "000000"})
check("mauvais code refusé en français", r.status_code == 401 and "Code incorrect" in r.json().get("detail", "")
      and not r.json().get("restart"), r.text[:120])
r = post(s, {"code": totp(SECRET)})
me = s.get(f"{BASE}/api/me")
check("bon code TOTP → connecté", r.status_code == 200 and (r.json().get("user") or {}).get("role") == "vendeur"
      and me.status_code == 200, f"HTTP {r.status_code}")
check("cookie d'attente effacé", "dlec_mfa" not in s.cookies)
s.post(f"{BASE}/api/logout", json={})

s = requests.Session()
r = post(s, {"code": totp(SECRET)})
check("code sans mot de passe préalable → retour à la connexion", r.status_code == 401 and r.json().get("restart"))

print("    (pause d'une minute : 10 tentatives de connexion par minute et par adresse)", flush=True)
time.sleep(61)
s = requests.Session()
step1(s)
last = None
for i in range(5):
    last = post(s, {"code": f"{i:06d}"})
check("5 codes faux → retour à la connexion", last.status_code == 401 and last.json().get("restart"), last.text[:120])
r = post(s, {"code": totp(SECRET)})
check("puis même le bon code est refusé (attente annulée)", r.status_code == 401 and r.json().get("restart"))

if "--recovery" in sys.argv:
    print("    (pause d'une minute)", flush=True)
    time.sleep(61)
    codes = [c for c in ENV.get(f"{KEY}_RECOVERY_CODES", "").split(",") if c]
    s = requests.Session()
    r, js = step1(s)
    used = codes[-1]
    if js.get("step") != "code":
        check("code de secours accepté", False, f"étape 1 : HTTP {r.status_code}")
    else:
        r = post(s, {"code": " " + used.lower() + " "})  # saisie approximative : minuscules et espaces
        ok = r.status_code == 200 and (r.json().get("user") or {}).get("role") == "vendeur"
        check("code de secours accepté (minuscules, espaces)", ok, f"HTTP {r.status_code}")
        if ok:  # usage unique : on ne le garde plus
            lines = open(ENV_FILE, encoding="utf-8").read().splitlines()
            with open(ENV_FILE, "w", encoding="utf-8") as f:
                for line in lines:
                    if line.startswith(f"{KEY}_RECOVERY_CODES="):
                        line = f"{KEY}_RECOVERY_CODES={','.join(codes[:-1])}"
                    f.write(line + "\n")
            print(f"    code de secours utilisé retiré de chatbot/.env ({len(codes) - 1} restants)")
            s.post(f"{BASE}/api/logout", json={})
            s = requests.Session()
            r, js = step1(s)
            r = post(s, {"code": used})
            check("le même code de secours ne resservira pas",
                  js.get("step") == "code" and r.status_code == 401 and not r.json().get("restart"))

caisse = ENV.get("CAISSE_USER")
if caisse and ENV.get(f"{caisse.upper()}_PASSWORD"):
    s = requests.Session()
    r = post(s, {"username": caisse, "password": ENV[f"{caisse.upper()}_PASSWORD"]})
    check(f"{caisse} (sans 2FA) : connexion directe inchangée", r.status_code == 200 and "user" in r.json())

print(f"{sum(OK)}/{len(OK)} vérifications passées")
sys.exit(0 if all(OK) else 1)
