"""Décrit les outils pour un LLM (schéma JSON) à partir de leur signature et de leur docstring.
Une seule source : les mêmes fonctions servent au serveur MCP et à l'agent web."""
import inspect
import json

from .ecriture import OUTILS as ECRITURE
from .lecture import OUTILS as LECTURE

TOUS = LECTURE + ECRITURE
from .session import AxelorError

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
    except AxelorError as e:
        return json.dumps({"erreur": str(e)}, ensure_ascii=False)
    except (TypeError, ValueError) as e:
        return json.dumps({"erreur": f"paramètres invalides : {e}"}, ensure_ascii=False)
