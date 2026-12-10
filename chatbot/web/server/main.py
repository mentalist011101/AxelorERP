"""Serveur du front DLEC : sert le build du front et /api. Aucune clé ne part vers le navigateur.

- Connexion avec le compte Axelor de l'utilisateur : la UserSession reste ici, liée à un cookie HttpOnly,
  SameSite=Strict. Le mot de passe n'est ni stocké, ni renvoyé, ni journalisé.
- Conversation : POST /api/chat → flux SSE (status, card, text, suggestions, done, error).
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
from dlec_tools.lecture import articles_en_rupture  # noqa: E402
from dlec_tools.session import AxelorError, UserSession  # noqa: E402

from . import store  # noqa: E402
from .chat import Conversation, run_turn  # noqa: E402
from .labels import ROLE_LABEL, SHORTCUTS  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("dlec.web")

COOKIE = "dlec_sid"
IDLE_S = 8 * 3600
MAX_CHARS = 2000
RATE_PER_MIN = 30
LOGIN_PER_MIN = 10
DIST = os.environ.get("CHAT_DIST") or os.path.join(os.path.dirname(HERE), "app", "dist")

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
_sessions, _login_hits = {}, {}
_lock = threading.Lock()
_llm = {}


class WebSession:
    def __init__(self, axelor):
        self.axelor = axelor
        self.username = axelor.user.get("login")
        self.last_seen = time.time()
        self.hits = deque()
        self.conversations = {}
        try:
            self.company = (_company(axelor) or {}).get("name")
        except AxelorError:
            self.company = None


def _llm_client():
    if "c" not in _llm:
        _llm["c"], _llm["model"] = agent.client()
    return _llm["c"], _llm["model"]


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
            "shortcuts": [{"label": a, "icon": b, "message": c, "accent": d} for a, b, c, d in SHORTCUTS.get(s.role, [])]}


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
        username, password = str(body.get("username", "")).strip(), str(body.get("password", ""))
    except (ValueError, AttributeError):
        return _deny(400, "Requête invalide.")
    if not username or not password or len(username) > 100 or len(password) > 200:
        return _deny(400, "Identifiant et mot de passe requis.")
    try:
        axelor = await run_in_threadpool(UserSession, username, password)
    except AxelorError:
        log.info("connexion refusée")
        return _deny(401, "Identifiant ou mot de passe incorrect.")
    except Exception as e:  # Axelor injoignable
        log.warning("connexion impossible : %s", type(e).__name__)
        return _deny(503, "Axelor ne répond pas. Réessayez dans un instant.")
    ws = await run_in_threadpool(WebSession, axelor)
    sid = secrets.token_urlsafe(32)
    with _lock:
        old = request.cookies.get(COOKIE)
        _sessions.pop(old, None)
        _sessions[sid] = ws
    log.info("connexion ok, rôle %s", axelor.role)
    resp = JSONResponse(_profile(ws))
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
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
    """Alerte de l'accueil : articles en rupture ou en stock faible (lecture directe, sans le modèle)."""
    ws = _session(request)
    if not ws:
        return _deny(401, "Non connecté.")
    if ws.axelor.role == "admin":
        return {"alert": None}
    try:
        res = await run_in_threadpool(articles_en_rupture, ws.axelor)
    except AxelorError:
        return {"alert": None}
    items = res.get("ruptures", []) + res.get("stock_faible", [])
    if not items:
        return {"alert": None}
    first = items[0]
    what = "en rupture" if first in res.get("ruptures", []) else "presque épuisé"
    return {"alert": {"count": len(items), "headline": f"{first['nom']} : {what}",
                      "message": "Quels articles sont en rupture ou en stock faible ?"}}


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
        llm, model = _llm_client()
    except Exception:
        conv.lock.release()
        raise

    def events():
        try:
            yield _sse("meta", {"conversation_id": conv.id, "title": store.title_of(conv.transcript[0]["text"])
                                if conv.transcript else store.title_of(message)})
            for kind, data in run_turn(conv, ws.axelor, llm, model, message):
                yield _sse(kind, data)
        except Exception as e:  # jamais de trace vers le navigateur
            log.error("erreur pendant la réponse : %s", type(e).__name__)
            yield _sse("error", {"message": "Une erreur inattendue est survenue. Réessayez."})
        finally:
            conv.lock.release()

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


@app.get("/api/health")
async def health():
    return {"ok": True}


if os.path.isdir(DIST):
    app.mount("/", StaticFiles(directory=DIST, html=True), name="front")
else:
    @app.get("/")
    async def no_build():
        return Response("Front non construit : lancez chatbot/web/run.sh.", media_type="text/plain")
