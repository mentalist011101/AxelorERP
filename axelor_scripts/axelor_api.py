"""Petit client pour l'API REST d'Axelor (authentification par clé d'API).

- Lit AXELOR_URL et AXELOR_API_KEY dans l'environnement ou dans un fichier .env.
- Mode « dry-run » par défaut : aucune écriture tant que dry_run=True.
- get_or_create() cherche d'abord l'enregistrement : les scripts peuvent être relancés sans créer de doublons.
"""
import json
import os
import sys
import time

import requests

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


class AxelorError(RuntimeError):
    pass


LOCK_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".axelor.lock")


def _exclusive_lock(wait_s=600):
    """Un seul script à la fois avec la clé d'API : deux clients qui l'utilisent en même temps
    provoquent des refus d'Axelor (« Error while committing the transaction », redirection ?error).
    Le verrou est un fichier du dossier, donc partagé entre conteneurs qui montent ce dossier."""
    try:
        import fcntl
    except ImportError:  # Windows : pas de verrou
        return None
    f = open(LOCK_PATH, "w")
    start = time.time()
    while True:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return f  # gardé ouvert jusqu'à la fin du processus
        except BlockingIOError:
            if time.time() - start > wait_s:
                raise AxelorError("Un autre script utilise déjà la clé d'API depuis 10 min : arrêt.")
            if int(time.time() - start) % 30 == 0:
                print("… un autre script utilise la clé d'API, attente", file=sys.stderr)
            time.sleep(1)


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
        self._lock = _exclusive_lock()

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

    def _call(self, method, url, read_only, **kw):
        """Requête HTTP avec reprise : si Axelor renvoie sa page HTML (session expirée ou serveur
        en redémarrage), on oublie le cookie de session et on réessaie ; rien n'a été traité.
        Une coupure réseau n'est réessayée que pour une lecture (une écriture a pu passer)."""
        kw.setdefault("timeout", self.timeout)
        last = None
        for attempt in range(4):
            if attempt:
                time.sleep(5 * attempt)
            try:
                r = self.s.request(method, url, **kw)
            except (requests.ConnectionError, requests.Timeout) as e:
                if not read_only:
                    raise AxelorError(f"Coupure réseau pendant une écriture ({url}) : vérifier puis relancer. {e}")
                last = f"coupure réseau : {e}"
                continue
            html = "text/html" in r.headers.get("Content-Type", "") or r.text.lstrip().startswith("<!DOCTYPE")
            if html and r.status_code < 500:
                self.s.cookies.clear()
                last = f"page HTML reçue ({r.url}) : clé refusée, session expirée ou serveur en redémarrage"
                continue
            return r
        raise AxelorError(f"Axelor ne répond pas en JSON après 4 essais — {last}")

    def get(self, path, **params):
        return self._check(self._call("GET", f"{self.base}{path}", True, params=params))

    # ---------- métadonnées ----------
    def fields(self, model):
        """Description des champs d'un modèle (nom, type, obligatoire, cible...)."""
        return self.get(f"/ws/meta/fields/{model}")

    # ---------- lecture ----------
    def search(self, model, criteria=None, fields=None, limit=50, offset=0):
        body = {"offset": offset, "limit": limit, "fields": fields or ["id", "version"]}
        if criteria:
            body["data"] = {"criteria": criteria, "operator": "and"}
        js = self._check(self._call("POST", f"{self.base}/ws/rest/{model}/search", True, json=body))
        return js.get("data") or [], js.get("total")

    def find_one(self, model, field, value, fields=None):
        rows, _ = self.search(model, [{"fieldName": field, "operator": "=", "value": value}], fields, limit=2)
        if len(rows) > 1:
            raise AxelorError(f"Plusieurs {model} avec {field} = {value!r}")
        return rows[0] if rows else None

    # ---------- fichiers et actions ----------
    def upload_file(self, path, file_type="application/zip"):
        """Envoie un fichier en un seul morceau (/ws/files/upload) et renvoie la fiche MetaFile créée."""
        if self.dry_run:
            return {"id": None, "_dry_run": True, "fileName": os.path.basename(path)}
        data = open(path, "rb").read()
        r = self._call("POST", f"{self.base}/ws/files/upload", False, data=data, timeout=max(self.timeout, 120), headers={
            "Content-Type": "application/octet-stream",
            "X-File-Name": os.path.basename(path),
            "X-File-Type": file_type,
            "X-File-Size": str(len(data)),
            "X-File-Offset": "0",
        })
        js = self._check(r)
        if not js.get("id"):
            raise AxelorError(f"Envoi de {path} incomplet : {json.dumps(js)[:500]}")
        return js

    def action(self, name, model, context, timeout=600):
        """Exécute une action Axelor (comme un bouton) ; renvoie la liste des réponses de l'action.
        Lève AxelorError si l'action signale une erreur."""
        if self.dry_run:
            return [{"_dry_run": True, "action": name}]
        body = {"action": name, "model": model, "data": {"context": {"_model": model, **context}}}
        js = self._check(self._call("POST", f"{self.base}/ws/action", False, json=body, timeout=timeout))
        items = js.get("data") or []
        items = items if isinstance(items, list) else [items]
        for it in items:
            if isinstance(it, dict) and (it.get("error") or it.get("exception")):
                raise AxelorError(f"Action {name} : {json.dumps(it, ensure_ascii=False)[:1500]}")
        return items

    # ---------- écriture ----------
    def create(self, model, data):
        if self.dry_run:
            return {"id": None, "_dry_run": True, **data}
        js = self._check(self._call("PUT", f"{self.base}/ws/rest/{model}", False, json={"data": data}))
        return js["data"][0]

    def update(self, model, record_id, version, data):
        if self.dry_run:
            return {"id": record_id, "_dry_run": True, **data}
        payload = {"data": {"id": record_id, "version": version, **data}}
        js = self._check(self._call("POST", f"{self.base}/ws/rest/{model}/{record_id}", False, json=payload))
        return js["data"][0]

    def delete(self, model, record_id):
        """Supprime un enregistrement (DELETE /ws/rest/<modèle>/<id>). Réservé aux nettoyages décidés
        explicitement (par exemple une ligne comptable vide en double)."""
        if self.dry_run:
            return {"id": record_id, "_dry_run": True}
        js = self._check(self._call("DELETE", f"{self.base}/ws/rest/{model}/{record_id}", False))
        return (js.get("data") or [{}])[0]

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


    def ensure_address(self, owner_model, owner, addr, partner=True):
        """Donne une adresse à un partenaire (adresse principale + adresse de facturation et livraison)
        ou à une société. Ne remplace jamais une adresse existante."""
        field = "mainAddress" if partner else "address"
        label = f"{owner.get('name') or owner.get('id')}"
        if owner.get("id"):
            cur = self.search(owner_model, [{"fieldName": "id", "operator": "=", "value": owner["id"]}],
                              fields=["id", "version", field], limit=1)[0]
            if cur and cur[0].get(field):
                self.log.append(("INCHANGÉ", "com.axelor.apps.base.db.Address", label))
                return
            owner = {**owner, "version": cur[0]["version"] if cur else 0}
        code = addr.get("country", "CM")
        cache = self.__dict__.setdefault("_countries", {})
        country = cache.get(code) or self.find_one("com.axelor.apps.base.db.Country", "alpha2Code", code,
                                                   fields=["id", "name"])
        if not country:
            # une installation sans données de démonstration n'a que quelques pays
            if code not in COUNTRIES:
                raise AxelorError(f"Pays {code} introuvable et absent de COUNTRIES (axelor_api.py)")
            # le modèle d'adresse est obligatoire : on prend le modèle générique, celui de la France
            tpl = self.find_one("com.axelor.apps.base.db.AddressTemplate", "name", "DEFAULT", fields=["id", "name"])
            if not tpl:
                raise AxelorError("Modèle d'adresse DEFAULT introuvable")
            country = self.create("com.axelor.apps.base.db.Country",
                                  {"alpha2Code": code, **COUNTRIES[code], "addressTemplate": {"id": tpl["id"]}})
            self.log.append(("A CRÉER (dry-run)" if self.dry_run else "CRÉÉ", "com.axelor.apps.base.db.Country",
                             COUNTRIES[code]["name"]))
            country = {**country, "name": COUNTRIES[code]["name"]}
        cache[code] = country  # en simulation : une seule ligne « A CRÉER » pour le pays
        # Le modèle d'adresse DEFAULT exige rue (streetName), code postal (zip) et ville (fiche City).
        street = addr.get("street") or "Centre-ville"
        zip_code = addr.get("zip") or "00000"  # pas de code postal au Cameroun
        city = cache.get(("city", code, addr["city"])) or self.find_one(
            "com.axelor.apps.base.db.City", "name", addr["city"], fields=["id", "name"])
        if not city:
            city = self.create("com.axelor.apps.base.db.City",
                               {"name": addr["city"], "zip": zip_code, "country": {"id": country.get("id")}})
            self.log.append(("A CRÉER (dry-run)" if self.dry_run else "CRÉÉE", "com.axelor.apps.base.db.City",
                             addr["city"]))
        cache[("city", code, addr["city"])] = city
        addr = {**addr, "street": street, "zip": zip_code}
        line6 = " ".join(x for x in (addr.get("zip", ""), addr["city"]) if x)
        full = " ".join(x for x in (addr.get("street", ""), line6, country.get("name", "")) if x)
        address = self.create("com.axelor.apps.base.db.Address", {
            "addressL4": street, "streetName": street, "addressL6": line6, "townName": addr["city"],
            "zip": zip_code, "city": {"id": city.get("id")}, "country": {"id": country.get("id")},
            "fullName": full, "formattedFullName": full.replace(" " + country.get("name", ""), "\n" + country.get("name", "")),
        })
        if not self.dry_run:
            if partner:
                self.create("com.axelor.apps.base.db.PartnerAddress", {
                    "partner": {"id": owner["id"]}, "address": {"id": address["id"]},
                    "isInvoicingAddr": True, "isDeliveryAddr": True, "isDefaultAddr": True})
            self.update(owner_model, owner["id"], owner["version"], {field: {"id": address["id"]}})
        self.log.append(("A CRÉER (dry-run)" if self.dry_run else "CRÉÉE", "com.axelor.apps.base.db.Address",
                         f"{label} : {full}"))

# Pays créés au besoin (codes ISO 3166)
COUNTRIES = {
    "CM": {"name": "CAMEROUN", "alpha3Code": "CMR", "numericCode": "120", "phonePrefix": "+237"},
}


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
