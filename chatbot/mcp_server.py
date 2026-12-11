"""Serveur MCP du chatbot DLEC (pour Claude Desktop ou tout client MCP).

Une instance = un utilisateur Axelor, lu dans l'environnement :
  AXELOR_URL, DLEC_USER, DLEC_PASSWORD
Axelor applique les droits de cet utilisateur ; les outils filtrent en plus les champs sensibles.

  python mcp_server.py        # transport stdio
"""
import functools
import inspect
import os
import sys

from dotenv import load_dotenv
from mcp.server.mcpserver import MCPServer  # SDK MCP 2.x (FastMCP renommé)

from dlec_tools.registry import TOUS, pour_role
from dlec_tools.session import MfaUnavailable, open_session

load_dotenv()
mcp = MCPServer("dlec-axelor")
_session = None


def session():
    global _session
    if _session is None:
        _session = open_session(os.environ["DLEC_USER"], os.environ["DLEC_PASSWORD"])
    return _session


def expose(fn):
    @functools.wraps(fn)
    def wrapper(**kwargs):
        return fn(session(), **kwargs)
    sig = inspect.signature(fn)
    wrapper.__signature__ = sig.replace(parameters=list(sig.parameters.values())[1:])
    wrapper.__annotations__ = {k: v for k, v in fn.__annotations__.items() if k != "s"}
    mcp.tool()(wrapper)


# Outils publiés selon le rôle de l'utilisateur (connexion au démarrage) ; sans Axelor joignable : tous.
try:
    OUTILS = pour_role(session().role)
except MfaUnavailable as e:  # 2FA : pas de terminal pour le code, on s'arrête (stdout est réservé au protocole)
    print(f"dlec-axelor : {e}", file=sys.stderr)
    sys.exit(1)
except Exception:  # noqa: BLE001
    OUTILS = TOUS
for f in OUTILS:
    expose(f)

if __name__ == "__main__":
    mcp.run()
