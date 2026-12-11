"""Boucle agent en flux : un message de l'utilisateur → évènements status, step, card, text, note, suggestions,
done/error.

Mêmes règles que agent_cli : outils selon le rôle, ConfirmationGuard par conversation (un « oui » ne vaut que
pour un aperçu montré avant le dernier message de l'utilisateur)."""
import json
import logging
import re
import threading
import time
import uuid

import openai

from dlec_tools.agent import MAX_TOOL_ROUNDS, system_prompt
from dlec_tools.registry import ConfirmationGuard, pour_role, schemas
from dlec_tools.session import AxelorError, SessionExpired

from . import cards as C
from .labels import STATUS, suggestions

log = logging.getLogger("dlec.chat")
LOOKUP_TOOLS = {"rechercher_client", "rechercher_article"}  # étapes intermédiaires d'une action
KEEP_USER_TURNS = 6        # le modèle voit les 6 derniers échanges : moins de jetons, mêmes réponses
TOOL_RESULT_MAX = 3000     # caractères d'un résultat d'outil gardés dans l'historique
RATE_LIMIT_TRIES = 4


class Conversation:
    def __init__(self, username, conv_id=None):
        self.id = conv_id or uuid.uuid4().hex
        self.username = username
        self.history = []          # messages du modèle (sans le prompt système)
        self.transcript = []       # ce que le front ré-affiche : questions, textes, cartes, suggestions
        self.guard = ConfirmationGuard()
        self.lock = threading.Lock()
        self.install = {}          # état connu des étapes d'installation (carte de progression)
        self.last_sale = None


def _window(history):
    """Derniers échanges seulement, en coupant sur un message de l'utilisateur (paires outil intactes)."""
    users = [i for i, m in enumerate(history) if m.get("role") == "user"]
    start = users[-KEEP_USER_TURNS] if len(users) > KEEP_USER_TURNS else 0
    return history[start:]


def _same(a, b):
    """Deux cartes identiques à l'identifiant près. Pour un aperçu de confirmation, titre et lignes suffisent
    (le jeton d'exécution diffère à chaque appel)."""
    if a["type"] != b["type"]:
        return False
    if a["type"] == "confirmation":
        return a.get("title") == b.get("title") and a.get("lines") == b.get("lines")
    return {k: v for k, v in a.items() if k != "id"} == {k: v for k, v in b.items() if k != "id"}


class LLMBusy(Exception):
    """Tous les fournisseurs refusent encore (quota ou surcharge) après plusieurs attentes."""


_cooldown = {}  # fournisseur → instant jusqu'auquel on ne le sollicite plus (après un refus)
COOLDOWN_S = 60


def _refusal(name, e):
    """Journalise un refus (chiffres seulement : le message du fournisseur contient l'identifiant du compte)
    et renvoie l'attente conseillée, en secondes."""
    nums = dict(re.findall(r"\b(Limit|Used|Requested)\s*:?\s*(\d+)", str(e)))
    status = getattr(e, "status_code", None) or type(e).__name__
    log.warning("llm %s refuse (%s) %s", name, status, " ".join(f"{k}={v}" for k, v in nums.items()))
    try:
        wait = int(float(e.response.headers.get("retry-after", 20)))
    except (TypeError, ValueError, AttributeError):
        wait = 20
    return min(60, max(3, wait))


# Gemini 2.5 refuse un appel d'outil rejoué sans « thought_signature » (400). On garde la sienne ; pour un
# appel fait par un autre fournisseur (Groq avant la bascule), la valeur neutre documentée par Google.
NEUTRAL_SIGNATURE = {"google": {"thought_signature": "skip_thought_signature_validator"}}


def _for_provider(name, messages):
    """Historique adapté au fournisseur : signature pour Gemini, champ retiré pour les autres (Groq le refuse)."""
    out = []
    for m in messages:
        if m.get("tool_calls"):
            calls = []
            for c in m["tool_calls"]:
                c = {k: v for k, v in c.items() if k != "extra_content"}
                if name == "gemini":
                    c["extra_content"] = m.get("_extra", {}).get(c["id"]) or NEUTRAL_SIGNATURE
                calls.append(c)
            m = {**m, "tool_calls": calls}
        out.append({k: v for k, v in m.items() if k != "_extra"})
    return out


def _open(llms, messages, tools):
    """Ouvre un appel en flux chez le premier fournisseur disponible ; bascule sur le suivant en cas de quota
    (429), de surcharge (5xx) ou de réseau. Renvoie (flux, nom, None) ou (None, None, secondes à attendre)."""
    now = time.time()
    order = [p for p in llms if _cooldown.get(p[0], 0) <= now] or list(llms)
    waits = []
    for name, llm, model in order:
        try:
            stream = llm.chat.completions.create(model=model, messages=_for_provider(name, messages), tools=tools,
                                                 temperature=0.1, max_tokens=1200, stream=True)
            if name != llms[0][0]:
                log.info("llm : réponse de %s (secours)", name)
            return stream, name, None
        except openai.RateLimitError as e:
            waits.append(_refusal(name, e))
        except (openai.InternalServerError, openai.APIConnectionError, openai.APITimeoutError) as e:
            waits.append(_refusal(name, e))
        _cooldown[name] = time.time() + COOLDOWN_S
    return None, None, min(waits) if waits else 20


CONTEXTS = {"boutique": "Boutique", "reserve": "Réserve", "societe": "toute la société"}
PERIOD_CONTEXTS = {"periode-jour", "periode-semaine", "periode-mois"}  # question posée depuis les Reportings
PERIOD_TOOLS = {"meilleures_ventes", "marge_periode", "mouvements_stock"}  # outils à paramètres debut / fin
# la question nomme elle-même une période : on la laisse au modèle
NAMED_PERIOD = re.compile(r"\b(mois|semaines?|hier|ann[ée]e|jours?|depuis|janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre|\d{1,2}/\d{1,2})\b", re.I)


def run_turn(conv, s, llms, message, context=None):
    """Générateur d'évènements (type, données) pour un message de l'utilisateur. context : emplacement choisi
    dans la zone de saisie (boutique, reserve, societe), transmis au modèle seulement."""
    conv.guard.new_turn()
    where = CONTEXTS.get(context or "")
    period = None
    if context in PERIOD_CONTEXTS:  # dates exactes de la période affichée
        from .reporting import periode
        p = periode(context[8:])
        if not NAMED_PERIOD.search(message):
            period = (p["debut"].isoformat(), p["fin"].isoformat())
        where = (f"période affichée : du {p['debut']} au {p['fin']} ; passe debut={p['debut']} et fin={p['fin']} "
                 "aux outils qui ont ces paramètres, sauf si la question précise une autre période")
    conv.history.append({"role": "user", "content": f"[Contexte : {where}] {message}" if where else message})
    conv.transcript.append({"role": "user", "text": message})
    answer = {"role": "assistant", "text": "", "cards": [], "status": [], "steps": [], "suggestions": [],
              "note": None, "ts": time.time()}
    conv.transcript.append(answer)
    outils = pour_role(s.role)
    tools = schemas(outils)
    results, pending = [], []  # (outil, arguments, résultat) pour les suites
    try:
        for _ in range(MAX_TOOL_ROUNDS):
            messages = [{"role": "system", "content": system_prompt(s, web=True)}] + _window(conv.history)
            stream = None
            for attempt in range(RATE_LIMIT_TRIES):
                stream, provider, wait = _open(llms, messages, tools)
                if stream is not None or attempt == RATE_LIMIT_TRIES - 1:
                    break
                label = f"Le service de langage est très sollicité : nouvelle tentative dans {wait} s"
                answer["status"].append(label)
                yield "status", {"label": label, "kind": "wait"}
                time.sleep(wait)
            if stream is None:
                raise LLMBusy()
            content, calls, before = "", {}, answer["text"]
            for chunk in stream:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta
                if delta.content:
                    if not content:
                        for card in pending:  # une recherche suivie d'un texte : sa carte est utile
                            answer["cards"].append(card)
                            yield "card", card
                        pending.clear()
                        if answer["text"] and not answer["text"].endswith("\n"):
                            answer["text"] += "\n\n"
                            yield "text", {"delta": "\n\n"}
                    content += delta.content
                    answer["text"] += delta.content
                    yield "text", {"delta": delta.content}
                for tc in delta.tool_calls or []:
                    key = tc.index  # Gemini n'envoie pas d'index : chaque appel arrive entier, avec son id
                    if key is None:
                        key = tc.id or (next(reversed(calls)) if calls else 0)
                    c = calls.setdefault(key, {"id": "", "name": "", "arguments": "", "extra": None})
                    c["id"] = tc.id or c["id"]
                    if tc.function:
                        c["name"] += tc.function.name or ""
                        c["arguments"] += tc.function.arguments or ""
                    extra = (tc.model_extra or {}).get("extra_content")
                    if extra:
                        c["extra"] = extra
            if not calls:
                conv.history.append({"role": "assistant", "content": content})
                break
            if content:  # texte écrit avant un appel d'outil : le modèle le réécrit après, on ne le garde pas
                answer["text"] = before
                yield "text_reset", {"text": before}
            ordered = list(calls.values())
            for c in ordered:
                c["id"] = c["id"] or f"call_{uuid.uuid4().hex[:8]}"
            conv.history.append({"role": "assistant", "content": content or None, "tool_calls": [
                {"id": c["id"], "type": "function",
                 "function": {"name": c["name"], "arguments": c["arguments"] or "{}"}} for c in ordered],
                "_extra": {c["id"]: c["extra"] for c in ordered if c["extra"]}})
            for c, tc in zip(ordered, conv.history[-1]["tool_calls"]):
                name = c["name"]
                label = STATUS.get(name, "Consultation d'Axelor")
                answer["status"].append(label)
                yield "status", {"label": label, "tool": name}
                t0 = time.time()
                if period and name in PERIOD_TOOLS:
                    # le modèle choisit souvent ses propres dates (le mois) : la période affichée s'impose
                    try:
                        a = json.loads(tc["function"]["arguments"] or "{}")
                    except ValueError:
                        a = None
                    if isinstance(a, dict) and (a.get("debut"), a.get("fin")) != period:
                        a.update(debut=period[0], fin=period[1])
                        tc["function"]["arguments"] = json.dumps(a, ensure_ascii=False)
                raw = conv.guard.call(s, name, tc["function"]["arguments"], outils)
                ok = '"erreur"' not in raw[:20]
                ms = int((time.time() - t0) * 1000)
                log.info("outil %s %.1fs %s", name, ms / 1000, "ok" if ok else "erreur")
                step = {"label": label, "tool": name, "ms": ms, "ok": ok}
                answer["steps"].append(step)
                yield "step", step
                try:
                    args = json.loads(tc["function"]["arguments"] or "{}")
                except ValueError:
                    args = {}
                try:
                    results.append((name, args, json.loads(raw)))
                except ValueError:
                    results.append((name, args, None))
                for card in C.build(name, args, raw, s, conv):
                    if name in LOOKUP_TOOLS and card["type"] == "liste":
                        if not any(_same(c, card) for c in pending):
                            pending.append(card)  # montrée seulement si elle n'aboutit pas à une action
                        continue
                    if card["type"] in ("confirmation", "suivi"):
                        pending.clear()
                    if any(_same(c, card) for c in answer["cards"]):
                        continue  # le modèle a rappelé le même outil dans le même tour : une seule carte
                    answer["cards"].append(card)
                    yield "card", card
                conv.history.append({"role": "tool", "tool_call_id": tc["id"], "content": raw[:TOOL_RESULT_MAX]})
        else:
            msg = "Je n'ai pas réussi à répondre en un nombre raisonnable d'étapes. Reformulez votre demande."
            answer["text"] += msg
            yield "text", {"delta": msg}
        for card in pending:
            answer["cards"].append(card)
            yield "card", card
        answer["suggestions"] = suggestions(s.role, results, answer["cards"])
        if answer["suggestions"]:
            yield "suggestions", {"items": answer["suggestions"]}
        yield "done", {}
    except SessionExpired:
        log.info("session axelor expirée (2FA)")
        answer["error"] = "Votre session Axelor a expiré. Reconnectez-vous avec votre code de vérification."
        yield "error", {"message": answer["error"], "relogin": True}
    except AxelorError as e:
        log.warning("axelor: %s", type(e).__name__)
        answer["error"] = "Axelor ne répond pas ou votre session a expiré. Reconnectez-vous."
        yield "error", {"message": answer["error"]}
    except (openai.APIError, LLMBusy) as e:
        log.warning("llm: %s", type(e).__name__)
        shown = pending + [c for c in answer["cards"] if c["type"] != "erreur"]
        if shown:  # Axelor a déjà répondu (cartes affichées) : seul le commentaire manque, pas d'erreur
            for card in pending:
                answer["cards"].append(card)
                yield "card", card
            # une seule ligne discrète sous la carte (DESIGN.md), pas un message
            answer["note"] = ("Commentaire indisponible : le service de langage est saturé. "
                              "La carte ci-dessus vient directement d'Axelor.")
            yield "note", {"text": answer["note"]}
            answer["suggestions"] = suggestions(s.role, results, answer["cards"])
            if answer["suggestions"]:
                yield "suggestions", {"items": answer["suggestions"]}
            yield "done", {}
        else:
            answer["error"] = "Le service de langage ne répond pas pour le moment. Réessayez dans une minute."
            yield "error", {"message": answer["error"]}
