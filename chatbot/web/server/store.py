"""Liste des « Récents » : titre, date et utilisateur de chaque conversation, dans un fichier SQLite.
Le contenu des conversations reste en mémoire du serveur (il n'est pas écrit sur disque)."""
import os
import sqlite3
import threading
from datetime import datetime

DB = os.environ.get("CHAT_DB") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data",
                                                "recents.sqlite3")
_lock = threading.Lock()


def _conn():
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    c = sqlite3.connect(DB)
    c.execute("CREATE TABLE IF NOT EXISTS recents (id TEXT PRIMARY KEY, username TEXT NOT NULL, title TEXT NOT NULL,"
              " created TEXT NOT NULL, updated TEXT NOT NULL)")
    return c


def title_of(question):
    q = " ".join(question.split())
    return q if len(q) <= 40 else q[:39].rstrip() + "…"


def touch(conv_id, username, question=None):
    """Crée l'entrée (titre = première question, coupée à 40 caractères) ou met à jour sa date."""
    now = datetime.now().isoformat(timespec="seconds")
    with _lock, _conn() as c:
        if c.execute("SELECT 1 FROM recents WHERE id = ?", (conv_id,)).fetchone():
            c.execute("UPDATE recents SET updated = ? WHERE id = ?", (now, conv_id))
        else:
            c.execute("INSERT INTO recents VALUES (?, ?, ?, ?, ?)",
                      (conv_id, username, title_of(question or "Conversation"), now, now))


def recents(username, limit=30):
    with _lock, _conn() as c:
        rows = c.execute("SELECT id, title, updated FROM recents WHERE username = ? ORDER BY updated DESC LIMIT ?",
                         (username, limit)).fetchall()
    return [{"id": r[0], "title": r[1], "updated": r[2]} for r in rows]


def owner(conv_id):
    with _lock, _conn() as c:
        row = c.execute("SELECT username FROM recents WHERE id = ?", (conv_id,)).fetchone()
    return row[0] if row else None


def clear(username):
    """Efface les « Récents » d'un utilisateur (bouton corbeille). Renvoie le nombre d'entrées effacées."""
    with _lock, _conn() as c:
        return c.execute("DELETE FROM recents WHERE username = ?", (username,)).rowcount
