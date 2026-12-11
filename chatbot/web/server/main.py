"""Serveur du front DLEC : sert le build du front et /api. Aucune clé ne part vers le navigateur.

- Connexion avec le compte Axelor de l'utilisateur : la UserSession reste ici, liée à un cookie HttpOnly,
  SameSite=Strict. Le mot de passe n'est ni stocké, ni renvoyé, ni journalisé.
- Conversation : POST /api/chat → flux SSE (status, step, card, text, note, suggestions, done, error).
- Panneau de contexte : GET /api/context (article ou commande), mêmes outils que le chat, filtrés par rôle.
- Même origine seulement (pas de CORS), 30 messages par minute et par session, 2 000 caractères au plus.

Lancer : voir chatbot/web/README.md (port 8090, privé)."""
import json
import logging
import os
import secrets
import sys
import threading
import time
from collections import deque
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
CHATBOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, CHATBOT)

from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(CHATBOT, ".env"))

from fastapi import FastAPI, Request, Response  # noqa: E402
from fastapi.responses import JSONResponse, StreamingResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from starlette.concurrency import run_in_threadpool  # noqa: E402

from dlec_tools import agent  # noqa: E402
from dlec_tools.ecriture import _company  # noqa: E402
from dlec_tools.lecture import articles_en_rupture, factures_impayees  # noqa: E402
from dlec_tools import ecriture  # noqa: E402
from dlec_tools.session import AxelorError, BadMfaCode, MfaRequired, SessionExpired, UserSession  # noqa: E402

from . import context as ctx  # noqa: E402
from . import reporting  # noqa: E402
from . import store  # noqa: E402
from .chat import Conversation, run_turn  # noqa: E402
from .labels import DEFAULT_SUGGEST, ROLE_LABEL, SPACE, SPACES, STOCK_ROLES, commands, humanize_error  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("dlec.web")

COOKIE = "dlec_sid"
IDLE_S = 8 * 3600
MAX_CHARS = 2000
RATE_PER_MIN = 30
LOGIN_PER_MIN = 10
MFA_COOKIE = "dlec_mfa"  # mot de passe accepté, code de vérification attendu (2FA)
MFA_TTL_S = 300
MFA_TRIES = 5
DIST = os.environ.get("CHAT_DIST") or os.path.join(os.path.dirname(HERE), "app", "dist")

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
_sessions, _login_hits, _pending = {}, {}, {}
_lock = threading.Lock()
_llm = {}


class WebSession:
    def __init__(self, axelor):
        self.axelor = axelor
        self.username = axelor.user.get("login")
        self.last_seen = time.time()
        self.hits = deque()
        self.conversations = {}
        self.reporting = {}  # période → (instant, données), 60 s
        try:
            self.company = (_company(axelor) or {}).get("name")
        except AxelorError:
            self.company = None


def _llm_clients():
    """Fournisseurs LLM dans l'ordre (principal, puis secours éventuel), créés une fois."""
    if "list" not in _llm:
        _llm["list"] = agent.clients()
        log.info("fournisseurs LLM : %s", ", ".join(f"{n} ({m})" for n, _, m in _llm["list"]))
    return _llm["list"]


def _session(request):
    sid = request.cookies.get(COOKIE)
    now = time.time()
    with _lock:
        for k in [k for k, v in _sessions.items() if now - v.last_seen > IDLE_S]:
            _sessions.pop(k, None)
        ws = _sessions.get(sid) if sid else None
        if ws:
            ws.last_seen = now
    return ws


def _profile(ws):
    s = ws.axelor
    return {"user": {"name": s.user.get("name"), "login": ws.username, "role": s.role,
                     "role_label": ROLE_LABEL.get(s.role, s.role), "company": ws.company},
            "spaces": [{"key": k, "counter": SPACE[k][0], "label": SPACE[k][1], "icon": SPACE[k][2],
                        "message": SPACE[k][3]} for k in SPACES.get(s.role, [])],
            "commands": commands(s.role),
            "starters": DEFAULT_SUGGEST.get(s.role, []),
            "reporting": s.role in reporting.ROLE_BLOCKS,
            "axelor_url": os.environ.get("AXELOR_PUBLIC_URL") or None,
            # Paramètres : état de la double authentification et modèle utilisé (noms seulement, jamais de clé)
            "security": {"mfa": bool(getattr(s, "mfa", False))},
            "assistant": {"providers": _provider_names()}}


def _provider_names():
    try:
        return [{"name": n, "model": m} for n, _, m in _llm_clients()]
    except Exception:  # clé absente : le profil reste utilisable, la conversation dira l'erreur
        return []


def _deny(status, detail):
    return JSONResponse({"detail": detail}, status_code=status)


@app.middleware("http")
async def security(request: Request, call_next):
    # même origine seulement pour les requêtes qui modifient : Origin doit être l'hôte servi
    if request.method not in ("GET", "HEAD") and request.url.path.startswith("/api/"):
        origin = request.headers.get("origin")
        hosts = {request.headers.get("host"), request.headers.get("x-forwarded-host")}
        if origin and urlparse(origin).netloc not in hosts:
            return _deny(403, "Origine refusée.")
        if "application/json" not in (request.headers.get("content-type") or ""):
            return _deny(415, "Format attendu : JSON.")
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        "font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.post("/api/login")
async def login(request: Request):
    ip = request.client.host if request.client else "?"
    now = time.time()
    with _lock:
        hits = [t for t in _login_hits.get(ip, []) if now - t < 60]
        if len(hits) >= LOGIN_PER_MIN:
            return _deny(429, "Trop de tentatives. Patientez une minute.")
        _login_hits[ip] = hits + [now]
    try:
        body = await request.json()
        if not isinstance(body, dict):
            raise ValueError
    except ValueError:
        return _deny(400, "Requête invalide.")
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    if "code" in body:  # seconde étape (2FA) : code TOTP ou code de secours
        return await _login_code(request, str(body.get("code") or ""), secure)
    username, password = str(body.get("username", "")).strip(), str(body.get("password", ""))
    if not username or not password or len(username) > 100 or len(password) > 200:
        return _deny(400, "Identifiant et mot de passe requis.")
    try:
        axelor = await run_in_threadpool(UserSession, username, password)
    except MfaRequired as e:  # mot de passe juste : Axelor attend le code
        token = secrets.token_urlsafe(32)
        with _lock:
            for k in [k for k, v in _pending.items() if now - v["at"] > MFA_TTL_S]:
                _pending.pop(k, None)
            _pending.pop(request.cookies.get(MFA_COOKIE), None)
            _pending[token] = {"session": e.session, "at": now, "tries": 0}
        log.info("connexion : code de vérification demandé")
        resp = JSONResponse({"step": "code", "methods": e.methods})
        resp.set_cookie(MFA_COOKIE, token, httponly=True, samesite="strict", secure=secure, path="/api/login",
                        max_age=MFA_TTL_S)
        return resp
    except AxelorError:
        log.info("connexion refusée")
        return _deny(401, "Identifiant ou mot de passe incorrect.")
    except Exception as e:  # Axelor injoignable
        log.warning("connexion impossible : %s", type(e).__name__)
        return _deny(503, "Axelor ne répond pas. Réessayez dans un instant.")
    return await _open(request, axelor, secure)


async def _login_code(request, code, secure):
    token = request.cookies.get(MFA_COOKIE)
    with _lock:
        pending = _pending.get(token) if token else None
        if pending and time.time() - pending["at"] > MFA_TTL_S:
            _pending.pop(token, None)
            pending = None
    if not pending:
        return _restart("Le délai pour saisir le code est dépassé. Reconnectez-vous.")
    if not code.strip() or len(code) > 64:
        return _deny(400, "Saisissez le code de vérification.")
    try:
        axelor = await run_in_threadpool(pending["session"].verify_code, code)
    except BadMfaCode:
        with _lock:
            pending["tries"] += 1
            if pending["tries"] >= MFA_TRIES:
                _pending.pop(token, None)
        log.info("connexion : code refusé")
        if pending["tries"] >= MFA_TRIES:
            return _restart("Trop de codes incorrects. Reconnectez-vous.")
        return _deny(401, "Code incorrect. Vérifiez l'heure de votre téléphone et réessayez.")
    except Exception as e:  # Axelor injoignable pendant la vérification
        log.warning("vérification du code impossible : %s", type(e).__name__)
        return _deny(503, "Axelor ne répond pas. Réessayez dans un instant.")
    with _lock:
        _pending.pop(token, None)
    resp = await _open(request, axelor, secure)
    resp.delete_cookie(MFA_COOKIE, path="/api/login")
    return resp


def _restart(detail):
    resp = JSONResponse({"detail": detail, "restart": True}, status_code=401)
    resp.delete_cookie(MFA_COOKIE, path="/api/login")
    return resp


async def _open(request, axelor, secure):
    ws = await run_in_threadpool(WebSession, axelor)
    sid = secrets.token_urlsafe(32)
    with _lock:
        old = request.cookies.get(COOKIE)
        _sessions.pop(old, None)
        _sessions[sid] = ws
    log.info("connexion ok, rôle %s%s", axelor.role, " (2FA)" if axelor.mfa else "")
    resp = JSONResponse(_profile(ws))
    resp.set_cookie(COOKIE, sid, httponly=True, samesite="strict", secure=secure, path="/")
    return resp


@app.post("/api/logout")
async def logout(request: Request):
    with _lock:
        _sessions.pop(request.cookies.get(COOKIE), None)
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE, path="/")
    return resp


@app.get("/api/me")
async def me(request: Request):
    ws = _session(request)
    return JSONResponse(_profile(ws)) if ws else _deny(401, "Non connecté.")


@app.get("/api/conversations")
async def conversations(request: Request):
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    return {"items": await run_in_threadpool(store.recents, ws.username)}


@app.delete("/api/conversations")
async def clear_conversations(request: Request):
    """Corbeille des « Récents » : efface l'historique de l'utilisateur connecté, et lui seul."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    n = await run_in_threadpool(store.clear, ws.username)
    ws.conversations.clear()
    log.info("historique effacé (%d conversation(s))", n)
    return {"ok": True}


@app.get("/api/conversations/{conv_id}")
async def conversation(conv_id: str, request: Request):
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    conv = ws.conversations.get(conv_id)
    if not conv:
        return _deny(404, "Cette conversation n'est plus en mémoire (serveur redémarré ou autre session).")
    return {"id": conv.id, "messages": conv.transcript}


@app.get("/api/home")
async def home(request: Request):
    """Alerte de l'accueil et compteurs de l'Espace (articles à surveiller, factures à encaisser) :
    lecture directe, sans le modèle, seulement pour les rôles concernés."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    keys = {SPACE[k][0] for k in SPACES.get(ws.axelor.role, [])}
    out = {"alert": None, "counters": {}}
    if "factures" in keys:
        try:
            out["counters"]["factures"] = (await run_in_threadpool(factures_impayees, ws.axelor)).get("nombre", 0)
        except AxelorError:
            pass
    if "stock" not in keys or ws.axelor.role not in STOCK_ROLES:
        return out
    try:
        res = await run_in_threadpool(articles_en_rupture, ws.axelor)
    except AxelorError:
        return out
    items = res.get("ruptures", []) + res.get("stock_faible", [])
    out["counters"]["stock"] = len(items)
    if items:
        first = items[0]
        what = "en rupture" if first in res.get("ruptures", []) else "presque épuisé"
        out["alert"] = {"count": len(items), "headline": f"{first['nom']} : {what}",
                        "message": "Quels articles sont en rupture ou en stock faible ?"}
    return out


@app.get("/api/context")
async def context(kind: str, code: str, request: Request):
    """Fiche du panneau de contexte : article (code) ou commande (DV…)."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    if kind not in ("article", "commande") or not code or len(code) > 40:
        return _deny(400, "Requête invalide.")
    try:
        data = await run_in_threadpool(ctx.build, ws.axelor, kind, code)
    except AxelorError:
        return _deny(502, "Axelor ne répond pas. Réessayez dans un instant.")
    return data or _deny(404, "Introuvable dans Axelor.")


def _sse(kind, data):
    return f"event: {kind}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@app.post("/api/chat")
async def chat(request: Request):
    ws = _session(request)
    if not ws:
        return _deny(401, "Session expirée : reconnectez-vous.")
    try:
        body = await request.json()
        message = str(body.get("message", "")).strip()
        conv_id = body.get("conversation_id")
        where = str(body.get("context") or "")[:20]
    except (ValueError, AttributeError):
        return _deny(400, "Requête invalide.")
    if not message:
        return _deny(400, "Message vide.")
    if len(message) > MAX_CHARS:
        return _deny(413, f"Message trop long ({MAX_CHARS} caractères au plus).")
    now = time.time()
    while ws.hits and now - ws.hits[0] > 60:
        ws.hits.popleft()
    if len(ws.hits) >= RATE_PER_MIN:
        return _deny(429, "Trop de messages en une minute. Patientez un peu.")
    ws.hits.append(now)
    conv = ws.conversations.get(conv_id) if conv_id else None
    if conv_id and not conv:
        return _deny(404, "Cette conversation n'est plus disponible. Commencez-en une nouvelle.")
    if not conv:
        conv = Conversation(ws.username)
        ws.conversations[conv.id] = conv
    if not conv.lock.acquire(blocking=False):
        return _deny(409, "Une réponse est déjà en cours dans cette conversation.")
    try:
        await run_in_threadpool(store.touch, conv.id, ws.username, message)
        llms = _llm_clients()
    except Exception:
        conv.lock.release()
        raise

    def events():
        try:
            yield _sse("meta", {"conversation_id": conv.id, "title": store.title_of(conv.transcript[0]["text"])
                                if conv.transcript else store.title_of(message)})
            for kind, data in run_turn(conv, ws.axelor, llms, message, where):
                if kind == "error" and data.get("relogin"):  # 2FA : la session Axelor ne peut pas être rouverte seule
                    with _lock:
                        _sessions.pop(request.cookies.get(COOKIE), None)
                yield _sse(kind, data)
        except Exception as e:  # jamais de trace vers le navigateur
            log.error("erreur pendant la réponse : %s", type(e).__name__)
            yield _sse("error", {"message": "Une erreur inattendue est survenue. Réessayez."})
        finally:
            conv.lock.release()

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


REPORT_TTL_S = 60
# Boutons d'action des Reportings : seuls ces outils, avec ces paramètres (texte court ou nombre).
ACTIONS = {"transferer_stock": {"article": str, "quantite": float, "depuis": str, "vers": str},
           "commander_fournisseur": {"article": str, "quantite": float, "fournisseur": str}}


@app.get("/api/reporting")
async def get_reporting(request: Request, periode: str = "jour"):
    """Le point de la période (jour, semaine, mois), sans le modèle. Gardé 60 s par session."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    if periode not in reporting.PERIODES:
        return _deny(400, "Période inconnue.")
    hit = ws.reporting.get(periode)
    if hit and time.time() - hit[0] < REPORT_TTL_S and request.query_params.get("frais") != "1":
        return hit[1]
    try:
        data = await run_in_threadpool(reporting.build, ws.axelor, periode, ws.username)
    except SessionExpired:
        with _lock:
            _sessions.pop(request.cookies.get(COOKIE), None)
        return _deny(401, "Session expirée : reconnectez-vous.")
    except AxelorError:
        return _deny(502, "Axelor ne répond pas. Réessayez dans un instant.")
    ws.reporting[periode] = (time.time(), data)
    return data


@app.post("/api/actions")
async def run_action(request: Request):
    """Bouton d'action des Reportings : aperçu (confirmer=false) puis exécution (confirmer=true), avec la
    session de l'utilisateur. Seuls les outils et paramètres d'ACTIONS sont acceptés."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Session expirée : reconnectez-vous.")
    try:
        body = await request.json()
        tool, raw = str(body.get("tool") or ""), body.get("args") or {}
        confirm = body.get("confirmer") is True
    except (ValueError, AttributeError):
        return _deny(400, "Requête invalide.")
    spec = ACTIONS.get(tool)
    if not spec or not isinstance(raw, dict) or set(raw) - set(spec):
        return _deny(400, "Action inconnue.")
    args = {}
    try:
        for k, v in raw.items():
            if v is None or v == "":
                continue
            if spec[k] is float:
                v = float(v)
                if not 0 < v <= 100000:
                    raise ValueError
            else:
                v = str(v).strip()[:60]
            args[k] = v
    except (TypeError, ValueError):
        return _deny(400, "Paramètres invalides.")
    now = time.time()
    while ws.hits and now - ws.hits[0] > 60:
        ws.hits.popleft()
    if len(ws.hits) >= RATE_PER_MIN:
        return _deny(429, "Trop de demandes en une minute. Patientez un peu.")
    ws.hits.append(now)
    fn = getattr(ecriture, tool)
    try:
        res = await run_in_threadpool(lambda: fn(ws.axelor, **args, confirmer=confirm))
    except SessionExpired:
        with _lock:
            _sessions.pop(request.cookies.get(COOKIE), None)
        return _deny(401, "Session expirée : reconnectez-vous.")
    except AxelorError as e:
        log.info("action %s : refusée", tool)
        title, text, hint = humanize_error(str(e), tool)
        return {"erreur": {"titre": title, "texte": text, "conseil": hint}}
    log.info("action %s : %s", tool, "faite" if res.get("fait") else "aperçu")
    if res.get("fait"):
        ws.reporting.clear()
    res.pop("instruction", None)  # consigne destinée au modèle
    return res


@app.get("/api/health")
async def health():
    return {"ok": True}


if os.path.isdir(DIST):
    app.mount("/", StaticFiles(directory=DIST, html=True), name="front")
else:
    @app.get("/")
    async def no_build():
        return Response("Front non construit : lancez chatbot/web/run.sh.", media_type="text/plain")
