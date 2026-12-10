"""Boucle agent en flux : un message de l'utilisateur → évènements status, card, text, suggestions, done/error.

Mêmes règles que agent_cli : outils selon le rôle, ConfirmationGuard par conversation (un « oui » ne vaut que
pour un aperçu montré avant le dernier message de l'utilisateur)."""
import json
import logging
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


class LLMBusy(Exception):
    """Limite de débit du fournisseur toujours atteinte après plusieurs attentes."""


def _open(llm, model, messages, tools):
    """Ouvre un appel en flux. Sur limite de débit (429), renvoie (None, secondes à attendre)."""
    try:
        return llm.chat.completions.create(model=model, messages=messages, tools=tools, temperature=0.1,
                                           max_tokens=1200, stream=True), None
    except openai.RateLimitError as e:
        try:
            wait = int(float(e.response.headers.get("retry-after", 20)))
        except (TypeError, ValueError, AttributeError):
            wait = 20
        return None, min(60, max(3, wait))


def run_turn(conv, s, llm, model, message):
    """Générateur d'évènements (type, données) pour un message de l'utilisateur."""
    conv.guard.new_turn()
    conv.history.append({"role": "user", "content": message})
    conv.transcript.append({"role": "user", "text": message})
    answer = {"role": "assistant", "text": "", "cards": [], "status": [], "suggestions": [], "ts": time.time()}
    conv.transcript.append(answer)
    outils = pour_role(s.role)
    tools = schemas(outils)
    used, pending = [], []
    try:
        for _ in range(MAX_TOOL_ROUNDS):
            messages = [{"role": "system", "content": system_prompt(s, web=True)}] + _window(conv.history)
            stream = None
            for attempt in range(RATE_LIMIT_TRIES):
                stream, wait = _open(llm, model, messages, tools)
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
                    c = calls.setdefault(tc.index, {"id": "", "name": "", "arguments": ""})
                    c["id"] = tc.id or c["id"]
                    if tc.function:
                        c["name"] += tc.function.name or ""
                        c["arguments"] += tc.function.arguments or ""
            if not calls:
                conv.history.append({"role": "assistant", "content": content})
                break
            if content:  # texte écrit avant un appel d'outil : le modèle le réécrit après, on ne le garde pas
                answer["text"] = before
                yield "text_reset", {"text": before}
            ordered = [calls[i] for i in sorted(calls)]
            conv.history.append({"role": "assistant", "content": content or None, "tool_calls": [
                {"id": c["id"] or f"call_{uuid.uuid4().hex[:8]}", "type": "function",
                 "function": {"name": c["name"], "arguments": c["arguments"] or "{}"}} for c in ordered]})
            for c, tc in zip(ordered, conv.history[-1]["tool_calls"]):
                name = c["name"]
                label = STATUS.get(name, "Consultation d'Axelor")
                answer["status"].append(label)
                yield "status", {"label": label, "tool": name}
                t0 = time.time()
                raw = conv.guard.call(s, name, tc["function"]["arguments"], outils)
                ok = '"erreur"' not in raw[:20]
                log.info("outil %s %.1fs %s", name, time.time() - t0, "ok" if ok else "erreur")
                used.append(name)
                try:
                    args = json.loads(tc["function"]["arguments"] or "{}")
                except ValueError:
                    args = {}
                for card in C.build(name, args, raw, s, conv):
                    if name in LOOKUP_TOOLS and card["type"] == "liste":
                        pending.append(card)  # montrée seulement si elle n'aboutit pas à une action
                        continue
                    if card["type"] in ("confirmation", "suivi"):
                        pending.clear()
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
        answer["suggestions"] = suggestions(s.role, used, answer["cards"])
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
        answer["error"] = "Le service de langage ne répond pas pour le moment. Réessayez dans une minute."
        yield "error", {"message": answer["error"]}
