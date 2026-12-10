"""Code TOTP (RFC 6238 : SHA-1, 6 chiffres, 30 s), comme l'application d'authentification.

Réservé aux tests automatiques : le secret vient de chatbot/.env (<COMPTE>_TOTP_SECRET), jamais du dépôt."""
import base64
import hashlib
import hmac
import struct
import time


def totp(secret, at=None):
    s = secret.strip().upper().replace(" ", "")
    key = base64.b32decode(s + "=" * (-len(s) % 8))
    digest = hmac.new(key, struct.pack(">Q", int((at or time.time()) // 30)), hashlib.sha1).digest()
    o = digest[-1] & 15
    return f"{(struct.unpack('>I', digest[o:o + 4])[0] & 0x7FFFFFFF) % 1_000_000:06d}"


def code_for(user, env):
    """Fonction pour open_session(code=…) : calcule le code si le secret de test est dans env, sinon None."""
    secret = env.get(f"{user.upper().replace('.', '_')}_TOTP_SECRET")
    return (lambda: totp(secret)) if secret else None
