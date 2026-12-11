"""Connexion à Axelor avec le compte de l'utilisateur (et non la clé admin).

Axelor applique alors lui-même les droits du groupe : un vendeur ne peut pas valider
une facture, même en passant par le chatbot. Le rôle DLEC est déduit du groupe
(dlec_gerant, dlec_vendeur…) et sert au filtrage des champs sensibles, que l'API ne masque pas.
"""
import getpass
import os
import re
import sys
import time

import requests

ROLES = {
    "dlec_gerant": "gerant",
    "dlec_vendeur": "vendeur",
    "dlec_caisse": "caisse",
    "dlec_magasinier": "magasinier",
    "dlec_livreur": "livreur",
    "dlec_compta": "compta",
    "admins": "admin",
}


def _json(r):
    try:
        return r.json()
    except ValueError:
        return {}


class AxelorError(RuntimeError):
    """Erreur lisible, renvoyée telle quelle au LLM pour qu'il l'explique à l'utilisateur."""


class MfaRequired(AxelorError):
    """Mot de passe accepté, mais Axelor attend le code de vérification (2FA).

    `session` est la UserSession à moitié ouverte : appeler session.verify_code(code)."""

    def __init__(self, session, methods):
        super().__init__("Code de vérification requis.")
        self.session, self.methods = session, methods


class BadMfaCode(AxelorError):
    """Code TOTP ou code de secours refusé par Axelor (on peut réessayer)."""


class SessionExpired(AxelorError):
    """Session Axelor perdue alors que la 2FA est active : impossible de se reconnecter sans nouveau code."""


class MfaUnavailable(AxelorError):
    """Le compte a la 2FA mais aucun code ne peut être saisi (pas de terminal : serveur MCP, tâche planifiée)."""


TOTP_RE = re.compile(r"^\d{6}$")


class UserSession:
    """Session Axelor au nom de l'utilisateur.

    Double authentification (AOP 8.2.3) : si le compte a la 2FA, POST /callback avec le mot de passe répond
    {"route": {"path": "/mfa", "state": {"methods": [...]}}} et la session n'est pas encore authentifiée.
    Le constructeur lève alors MfaRequired ; la seconde étape est POST /callback?client_name=MfaClient
    avec {username, mfaCode, mfaMethod} (TOTP, ou RECOVERY pour un code de secours), dans la même session."""

    def __init__(self, username, password, base_url=None, timeout=30):
        self.base = (base_url or os.environ.get("AXELOR_URL", "http://localhost:8080")).rstrip("/")
        self.username, self._password = username, password
        self.timeout = timeout
        self.s = requests.Session()
        self.s.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
        self.user, self.role, self.group = {}, None, None
        self.mfa = False  # 2FA active : pas de reconnexion automatique possible
        self.login()

    # ---------- connexion ----------
    def login(self):
        if self.mfa:  # le code a servi une fois ; en redemander un est l'affaire de l'utilisateur
            raise SessionExpired("Session Axelor expirée : reconnectez-vous (code de vérification requis).")
        self.s.cookies.clear()
        r = self.s.post(f"{self.base}/callback", json={"username": self.username, "password": self._password},
                        timeout=self.timeout, allow_redirects=False)
        if r.status_code >= 400 or "JSESSIONID" not in self.s.cookies.get_dict():
            raise AxelorError(f"Connexion refusée pour {self.username} (HTTP {r.status_code})")
        route = _json(r).get("route") if isinstance(_json(r), dict) else None
        if isinstance(route, dict) and route.get("path") == "/mfa":
            methods = (route.get("state") or {}).get("methods") or ["TOTP"]
            raise MfaRequired(self, [m for m in methods if m in ("TOTP", "EMAIL")])
        self._load_identity()

    def verify_code(self, code, method=None):
        """Seconde étape : code à 6 chiffres de l'application (TOTP) ou code de secours (XXXX-XXXX)."""
        code = re.sub(r"\s+", "", str(code or ""))
        method = method or ("TOTP" if TOTP_RE.match(code) else "RECOVERY")
        if method == "RECOVERY":  # codes de secours : XXXX-XXXX, saisis parfois en minuscules
            code = code.upper()
        if not code or len(code) > 64:
            raise BadMfaCode("Code de vérification incorrect.")
        r = self.s.post(f"{self.base}/callback", params={"client_name": "MfaClient"}, headers=self._csrf(),
                        json={"username": self.username, "mfaCode": code, "mfaMethod": method},
                        timeout=self.timeout, allow_redirects=False)
        if r.status_code in (401, 403):
            raise BadMfaCode("Code de vérification incorrect.")
        if r.status_code >= 400:
            raise AxelorError(f"Vérification du code impossible (HTTP {r.status_code})")
        self.mfa = True
        try:
            self._load_identity()
        except SessionExpired:  # Axelor n'a pas ouvert la session malgré la réponse
            self.group = None
        if not self.group:
            self.mfa = False
            raise BadMfaCode("Code de vérification incorrect.")
        return self

    def _csrf(self):
        token = self.s.cookies.get("CSRF-TOKEN")
        return {"X-CSRF-Token": token} if token else {}

    def _load_identity(self):
        # Axelor 8 : /ws/public/app/info renvoie, avec une session ouverte, {"user": {"login", "name",
        # "group": "<code>", …}}. (/ws/app/info n'existe plus : HTTP 404.)
        try:
            info = self._raw("GET", "/ws/public/app/info")
        except AxelorError:
            info = {}
        data = info.get("data", info) if isinstance(info, dict) else {}
        if isinstance(info, dict) and isinstance(info.get("user"), dict):
            data = info
        user = data.get("user") if isinstance(data, dict) and isinstance(data.get("user"), dict) else {}
        login = (user or {}).get("login") or self.username
        group = (user or {}).get("group")
        group_code = group.get("code") if isinstance(group, dict) else group
        if not group_code:  # repli : lire la fiche utilisateur
            rows = self.search("com.axelor.auth.db.User", [("code", "=", login)], ["code", "name", "group.code"], 1)
            if rows:
                group_code = rows[0].get("group.code")
                user = {**(user or {}), "name": rows[0].get("name")}
        self.user = {"login": login, "name": (user or {}).get("name") or login}
        self.group = group_code
        self.role = ROLES.get(group_code or "", "inconnu")

    # ---------- requêtes ----------
    def _raw(self, method, path, **kw):
        for attempt in range(3):
            if attempt:
                time.sleep(2 * attempt)
            r = self.s.request(method, f"{self.base}{path}", headers=self._csrf(), timeout=self.timeout,
                               allow_redirects=False, **kw)
            html = r.status_code in (302, 303) or "text/html" in r.headers.get("Content-Type", "")
            if html or r.status_code == 401:  # session expirée : on se reconnecte une fois
                self.login() if attempt == 0 else None
                continue
            if r.status_code == 403:
                raise AxelorError("Accès refusé par Axelor : votre rôle n'a pas le droit de faire cela.")
            if r.status_code >= 400:
                raise AxelorError(f"Erreur Axelor HTTP {r.status_code} : {r.text[:300]}")
            js = r.json()
            if isinstance(js, dict) and js.get("status", 0) not in (0, None):
                msg = (js.get("data") or {}).get("message") if isinstance(js.get("data"), dict) else None
                # message traduit selon la langue de l'utilisateur (en : not authorized ; fr : pas autorisé)
                if msg and any(t in msg.lower() for t in ("not authorized", "pas autoris")):
                    raise AxelorError("Accès refusé par Axelor : votre rôle n'a pas le droit de faire cela.")
                raise AxelorError(f"Axelor a refusé : {msg or str(js)[:300]}")
            return js
        raise AxelorError("Axelor ne répond pas (session impossible à rétablir).")

    def search(self, model, criteria=(), fields=(), limit=50, sort=None, offset=0):
        """criteria : liste de (champ, opérateur, valeur), combinés par ET."""
        body = {"offset": offset, "limit": limit, "fields": list(fields)}
        if criteria:
            body["data"] = {"criteria": [{"fieldName": f, "operator": op, "value": v} for f, op, v in criteria],
                            "operator": "and"}
        if sort:
            body["sortBy"] = list(sort)
        js = self._raw("POST", f"/ws/rest/{model}/search", json=body)
        return js.get("data") or []

    def action(self, name, model, context):
        js = self._raw("POST", "/ws/action", json={"action": name, "model": model,
                                                   "data": {"context": {"_model": model, **context}}})
        return js.get("data") or []

    # ---------- lecture et écriture d'une fiche ----------
    def read(self, model, record_id):
        """Fiche complète, comme l'interface la charge (sert de contexte aux actions)."""
        js = self._raw("GET", f"/ws/rest/{model}/{record_id}")
        rows = js.get("data") or []
        if not rows:
            raise AxelorError(f"Fiche {model.rsplit('.', 1)[-1]} #{record_id} introuvable.")
        return rows[0]

    def save(self, model, data):
        """Crée (sans id) ou met à jour (avec id et version) une fiche ; renvoie la fiche enregistrée."""
        path = f"/ws/rest/{model}" + (f"/{data['id']}" if data.get("id") else "")
        js = self._raw("POST", path, json={"data": data})
        rows = js.get("data") or []
        return rows[0] if rows else {}


def open_session(username, password, code=None, **kw):
    """UserSession avec la seconde étape 2FA si le compte l'a activée.

    code : le code, ou une fonction qui le renvoie ; par défaut il est demandé au clavier (jamais lu dans .env)."""
    try:
        return UserSession(username, password, **kw)
    except MfaRequired as e:
        value = code() if callable(code) else code
        if value is None:
            if not sys.stdin.isatty():
                raise MfaUnavailable(f"Le compte {username} a la double authentification : lancez ce script "
                                  "dans un terminal pour saisir le code.") from None
            value = getpass.getpass("Code de vérification (application ou code de secours) : ")
        return e.session.verify_code(value)
