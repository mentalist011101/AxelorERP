"""Premier pas sur une base Axelor neuve : sécuriser le compte admin et créer la clé d'API des scripts.

1. Se connecte en admin avec le mot de passe d'usine (admin), ou avec ADMIN_PASSWORD si déjà changé.
2. Remplace le mot de passe admin par un mot de passe aléatoire.
3. Crée une clé d'API admin (UserToken, comme Préférences → Clés API : UserTokenController.createToken).
4. Écrit les deux valeurs dans les .env, sans jamais les afficher :
   - ADMIN_PASSWORD dans chatbot/.env et axelor_scripts/.env ;
   - AXELOR_API_KEY dans axelor_scripts/.env (et dans le .env racine s'il a déjà cette ligne).
5. Vérifie la connexion avec le nouveau mot de passe et un appel avec la nouvelle clé.

Usage : python bootstrap_admin.py [--key-days 90] [--keep-password]
"""
import argparse
import os
import re
import secrets
import string
import sys
from datetime import datetime, timedelta

import requests
from dotenv import dotenv_values

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ENV_SCRIPTS = os.path.join(HERE, ".env")
ENV_CHATBOT = os.path.join(ROOT, "chatbot", ".env")
ENV_ROOT = os.path.join(ROOT, ".env")
URL = (dotenv_values(ENV_SCRIPTS).get("AXELOR_URL") or os.environ.get("AXELOR_URL") or "http://localhost:8080").rstrip("/")


def set_env(path, key, value, only_if_present=False):
    text = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    if re.search(rf"(?m)^{key}=", text):
        text = re.sub(rf"(?m)^{key}=.*$", lambda _: f"{key}={value}", text)
    elif only_if_present:
        return
    else:
        text = text.rstrip("\n") + f"\n{key}={value}\n"
    open(path, "w", encoding="utf-8").write(text)


def new_password():
    alpha = string.ascii_letters + string.digits
    chars = [secrets.choice(alpha) for _ in range(14)] + [
        secrets.choice(string.ascii_uppercase), secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits), secrets.choice("@#%+")]
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def login(password):
    s = requests.Session()
    r = s.post(f"{URL}/callback", json={"username": "admin", "password": password}, timeout=30)
    if r.status_code != 200:
        return None
    token = s.cookies.get("CSRF-TOKEN")
    if token:
        s.headers["X-CSRF-Token"] = token
    s.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
    return s


def check(r, what):
    js = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
    if r.status_code != 200 or js.get("status", 0) not in (0, None):
        msg = (js.get("data") or {}).get("message") if isinstance(js.get("data"), dict) else None
        sys.exit(f"Échec : {what} (HTTP {r.status_code}) {msg or ''}")
    return js


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--key-days", type=int, default=90, help="validité de la clé d'API (jours)")
    ap.add_argument("--keep-password", action="store_true", help="ne pas changer le mot de passe admin")
    args = ap.parse_args()

    current = None
    s = login("admin")
    if s:
        current = "admin"
    else:
        current = dotenv_values(ENV_CHATBOT).get("ADMIN_PASSWORD")
        s = login(current) if current else None
    if not s:
        sys.exit("Connexion admin impossible (ni le mot de passe d'usine, ni ADMIN_PASSWORD de chatbot/.env).")
    print("Connexion admin : OK" + (" (mot de passe d'usine)" if current == "admin" else ""))

    js = check(s.post(f"{URL}/ws/rest/com.axelor.auth.db.User/search", json={
        "fields": ["id", "version", "code"],
        "data": {"criteria": [{"fieldName": "code", "operator": "=", "value": "admin"}]}}, timeout=30), "lecture admin")
    admin = js["data"][0]

    if not args.keep_password:
        pw = new_password()
        check(s.post(f"{URL}/ws/rest/com.axelor.auth.db.User/{admin['id']}", json={"data": {
            "id": admin["id"], "version": admin["version"], "password": pw, "forcePasswordChange": False}},
            timeout=30), "changement du mot de passe admin")
        set_env(ENV_CHATBOT, "ADMIN_PASSWORD", pw)
        set_env(ENV_SCRIPTS, "ADMIN_PASSWORD", pw)
        s, current = login(pw), pw
        if not s:
            sys.exit("Le nouveau mot de passe admin ne fonctionne pas : il est dans chatbot/.env (ADMIN_PASSWORD).")
        print("Mot de passe admin : changé, écrit dans chatbot/.env et axelor_scripts/.env (ADMIN_PASSWORD), connexion OK")

    # Axelor 8.2 redemande le mot de passe avant de créer une clé (UserTokenController.requiresIdentityCheck),
    # comme la fenêtre « Vérifiez votre identité » de l'interface (ws/auth/identity)
    check(s.post(f"{URL}/ws/auth/identity", json={"password": current}, timeout=30), "vérification d'identité")
    expires = (datetime.now() + timedelta(days=args.key_days)).strftime("%Y-%m-%dT%H:%M:%S")
    js = check(s.post(f"{URL}/ws/action", json={
        "action": "action-method-create-token", "model": "com.axelor.auth.db.UserToken",
        "data": {"context": {"_model": "com.axelor.auth.db.UserToken", "name": "dlec-scripts",
                             "expiresAt": expires, "_xUserId": admin["id"]}}}, timeout=60), "création de la clé d'API")
    key = None
    for item in js.get("data") or []:
        ctx = ((item or {}).get("view") or {}).get("context") or {}
        key = key or ctx.get("_apiKey")
    if not key:
        reasons = [str(i)[:300] for i in js.get("data") or [] if isinstance(i, dict) and not i.get("view")]
        sys.exit(f"Clé d'API non renvoyée par Axelor : {reasons}")
    set_env(ENV_SCRIPTS, "AXELOR_API_KEY", key)
    set_env(ENV_ROOT, "AXELOR_API_KEY", key, only_if_present=True)
    r = requests.post(f"{URL}/ws/rest/com.axelor.auth.db.User/search", json={"fields": ["code"], "limit": 1},
                      headers={"API-KEY": key, "Accept": "application/json"}, timeout=30)
    check(r, "appel avec la nouvelle clé d'API")
    print(f"Clé d'API : créée (valable {args.key_days} jours), écrite dans axelor_scripts/.env (AXELOR_API_KEY), appel OK")


if __name__ == "__main__":
    main()
