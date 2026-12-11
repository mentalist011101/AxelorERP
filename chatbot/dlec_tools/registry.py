"""Décrit les outils pour un LLM (schéma JSON) à partir de leur signature et de leur docstring.
Une seule source : les mêmes fonctions servent au serveur MCP et à l'agent web."""
import inspect
import json

from .ecriture import OUTILS as ECRITURE
from .installation import OUTILS as INSTALLATION
from .lecture import OUTILS as LECTURE
from .session import AxelorError, SessionExpired

TOUS = LECTURE + ECRITURE + INSTALLATION


def pour_role(role):
    """Outils proposés au LLM selon le rôle : moins d'outils = moins d'erreurs de choix.
    L'administrateur installe et consulte ; les employés consultent et travaillent."""
    return LECTURE + INSTALLATION if role == "admin" else LECTURE + ECRITURE

TYPES = {str: "string", int: "integer", float: "number", bool: "boolean"}


def _params(fn):
    sig = inspect.signature(fn)
    props, required = {}, []
    for name, p in list(sig.parameters.items())[1:]:  # le premier paramètre est la session
        typ = TYPES.get(p.annotation, "string")
        if p.default is inspect.Parameter.empty:
            props[name] = {"type": typ}
            required.append(name)
        else:
            # facultatif : les modèles envoient souvent null ; Groq refuse l'appel si le schéma l'interdit
            props[name] = {"type": [typ, "null"]}
    return {"type": "object", "properties": props, "required": required}


def schemas(outils=TOUS):
    """Format « tools » des API compatibles OpenAI (Groq, Gemini, Hugging Face, Claude…)."""
    return [{"type": "function", "function": {"name": fn.__name__, "description": inspect.getdoc(fn),
                                              "parameters": _params(fn)}} for fn in outils]


def call(session, name, arguments, outils=TOUS):
    """Exécute un outil et renvoie toujours du texte JSON (erreur comprise), pour le LLM."""
    fn = {f.__name__: f for f in outils}.get(name)
    if not fn:
        return json.dumps({"erreur": f"outil inconnu : {name}"}, ensure_ascii=False)
    try:
        args = json.loads(arguments) if isinstance(arguments, str) else (arguments or {})
        args = {k: v for k, v in (args or {}).items() if v is not None}  # null → valeur par défaut de l'outil
        return json.dumps(fn(session, **args), ensure_ascii=False, default=str)
    except SessionExpired:  # 2FA : pas de reconnexion seule, l'appelant renvoie à l'écran de connexion
        raise
    except AxelorError as e:
        return json.dumps({"erreur": str(e)}, ensure_ascii=False)
    except (TypeError, ValueError) as e:
        return json.dumps({"erreur": f"paramètres invalides : {e}"}, ensure_ascii=False)


class ConfirmationGuard:
    """Empêche le LLM de confirmer une écriture de lui-même.

    Un appel avec confirmer=true n'est exécuté que si l'aperçu du même outil, avec les mêmes paramètres,
    a été renvoyé lors d'un tour PRÉCÉDENT, c'est-à-dire avant le dernier message de l'utilisateur.
    Sinon, l'outil renvoie une erreur qui demande de montrer l'aperçu et d'attendre la réponse.
    (Constaté avec gpt-oss-120b : aperçu puis exécution d'une livraison dans le même tour.)
    Usage : guard.new_turn() à chaque message de l'utilisateur, puis guard.call(...) au lieu de call(...).
    """

    def __init__(self):
        self.turn = 0
        self.previews = {}  # clé (outil, paramètres sans confirmer) → tour où l'aperçu a été montré

    def new_turn(self):
        self.turn += 1

    @staticmethod
    def _key(name, args):
        clean = {k: v for k, v in args.items() if k != "confirmer" and v is not None}
        return name, json.dumps(clean, sort_keys=True, ensure_ascii=False)

    def call(self, session, name, arguments, outils=TOUS):
        try:
            args = json.loads(arguments) if isinstance(arguments, str) else dict(arguments or {})
        except ValueError:
            return call(session, name, arguments, outils)
        key = self._key(name, args or {})
        if args.get("confirmer"):
            shown = self.previews.get(key)
            if shown is None or shown >= self.turn:
                # on renvoie l'aperçu à la place : le modèle n'a plus qu'à le montrer et à s'arrêter
                preview = self.call(session, name, {k: v for k, v in args.items() if k != "confirmer"}, outils)
                try:
                    preview = json.loads(preview)
                except ValueError:
                    preview = {}
                return json.dumps({"non_execute": "L'utilisateur n'a pas encore confirmé cette action. Montre-lui ce "
                                                  "résumé, termine ta réponse et attends son « oui ».", **preview},
                                  ensure_ascii=False)
            self.previews.pop(key, None)
            return call(session, name, args, outils)
        out = call(session, name, args, outils)
        if '"a_confirmer": true' in out:
            self.previews[key] = self.turn
        return out
