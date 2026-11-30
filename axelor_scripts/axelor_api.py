"""Petit client pour l'API REST d'Axelor (authentification par clé d'API).

- Lit AXELOR_URL et AXELOR_API_KEY dans l'environnement ou dans un fichier .env.
- Mode « dry-run » par défaut : aucune écriture tant que dry_run=True.
- get_or_create() cherche d'abord l'enregistrement : les scripts peuvent être relancés sans créer de doublons.
"""
import json
import os
import sys

import requests

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


class AxelorError(RuntimeError):
    pass


class Axelor:
    def __init__(self, base_url=None, api_key=None, dry_run=True, timeout=30):
        self.base = (base_url or os.environ.get("AXELOR_URL", "http://localhost:8080")).rstrip("/")
        key = api_key or os.environ.get("AXELOR_API_KEY")
        if not key:
            sys.exit("AXELOR_API_KEY manquante : copier .env.example en .env et y mettre la clé.")
        self.s = requests.Session()
        self.s.headers.update({
            "API-KEY": key,
            "Accept": "application/json",
            "Content-Type": "application/json",
        })
        self.dry_run = dry_run
        self.timeout = timeout
        self.log = []  # (action, modèle, clé)

    # ---------- bas niveau ----------
    def _check(self, r):
        if r.status_code >= 400:
            raise AxelorError(f"HTTP {r.status_code} sur {r.request.method} {r.url} : {r.text[:1500]}")
        try:
            js = r.json()
        except ValueError:
            raise AxelorError(f"Réponse non JSON sur {r.url} : {r.text[:500]}")
        if isinstance(js, dict) and js.get("status", 0) not in (0, None):
            raise AxelorError(json.dumps(js, ensure_ascii=False)[:2000])
        return js

    def get(self, path, **params):
        return self._check(self.s.get(f"{self.base}{path}", params=params, timeout=self.timeout))

    # ---------- métadonnées ----------
    def fields(self, model):
        """Description des champs d'un modèle (nom, type, obligatoire, cible...)."""
        return self.get(f"/ws/meta/fields/{model}")

    # ---------- lecture ----------
    def search(self, model, criteria=None, fields=None, limit=50, offset=0):
        body = {"offset": offset, "limit": limit, "fields": fields or ["id", "version"]}
        if criteria:
            body["data"] = {"criteria": criteria, "operator": "and"}
        js = self._check(self.s.post(f"{self.base}/ws/rest/{model}/search", json=body, timeout=self.timeout))
        return js.get("data") or [], js.get("total")

    def find_one(self, model, field, value, fields=None):
        rows, _ = self.search(model, [{"fieldName": field, "operator": "=", "value": value}], fields, limit=2)
        if len(rows) > 1:
            raise AxelorError(f"Plusieurs {model} avec {field} = {value!r}")
        return rows[0] if rows else None

    # ---------- écriture ----------
    def create(self, model, data):
        if self.dry_run:
            return {"id": None, "_dry_run": True, **data}
        js = self._check(self.s.put(f"{self.base}/ws/rest/{model}", json={"data": data}, timeout=self.timeout))
        return js["data"][0]

    def update(self, model, record_id, version, data):
        if self.dry_run:
            return {"id": record_id, "_dry_run": True, **data}
        payload = {"data": {"id": record_id, "version": version, **data}}
        js = self._check(self.s.post(f"{self.base}/ws/rest/{model}/{record_id}", json=payload, timeout=self.timeout))
        return js["data"][0]

    def get_or_create(self, model, key_field, data):
        key = data[key_field]
        found = self.find_one(model, key_field, key, fields=["id", "version", key_field])
        if found:
            self.log.append(("EXISTE", model, key))
            return found
        rec = self.create(model, data)
        self.log.append(("A CRÉER (dry-run)" if self.dry_run else "CRÉÉ", model, key))
        return rec

    def upsert_by_name(self, model, data, name_field="name", create_only=()):
        """Retrouve l'enregistrement par son nom (ou un autre champ clé ; espaces et casse ignorés).
        S'il existe : met à jour les champs qui diffèrent (sauf ceux de create_only). Sinon : le crée."""
        fields = ["id", "version"] + [k for k in data if k not in create_only]
        rows, _ = self.search(model, fields=fields, limit=1000)
        target = norm(data[name_field])
        matches = [r for r in rows if norm(r.get(name_field)) == target]
        if len(matches) > 1:
            raise AxelorError(f"Plusieurs {model} nommés {data[name_field]!r} : doublon à régler à la main")
        if not matches:
            rec = self.create(model, data)
            self.log.append(("A CRÉER (dry-run)" if self.dry_run else "CRÉÉ", model, data[name_field]))
            return rec
        old = matches[0]
        diff = {k: v for k, v in data.items() if k not in create_only and not _same(old.get(k), v)}
        if not diff:
            self.log.append(("INCHANGÉ", model, data[name_field]))
            return old
        self.update(model, old["id"], old["version"], diff)
        label = "A METTRE À JOUR (dry-run)" if self.dry_run else "MIS À JOUR"
        self.log.append((f"{label} [{', '.join(diff)}]", model, data[name_field]))
        return {**old, **diff, "id": old["id"]}


def norm(value):
    """Compare sans tenir compte des espaces en trop ni de la casse."""
    return " ".join(str(value or "").split()).casefold()


def _same(old, new):
    if isinstance(new, list):
        ids = lambda xs: sorted((x or {}).get("id") for x in (xs or []) if isinstance(x, dict))
        return isinstance(old, list) and ids(old) == ids(new)
    if isinstance(new, dict) and "id" in new:
        return isinstance(old, dict) and old.get("id") == new["id"]
    if isinstance(new, (int, float)) and not isinstance(new, bool):
        try:
            return float(old) == float(new)
        except (TypeError, ValueError):
            return False
    return old == new


def ref(record):
    """Référence vers un enregistrement pour un champ relationnel ({"id": ...})."""
    if record and record.get("id"):
        return {"id": record["id"]}
    return None
