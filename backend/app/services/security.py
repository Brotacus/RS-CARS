from hashlib import sha256
from secrets import compare_digest, token_urlsafe
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import Depends, Header, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db, now
from ..models import Admin, AdminSession

COOKIE = "rs_session"
HASHER = PasswordHasher()
DUMMY = HASHER.hash(token_urlsafe(32))


def digest(raw):
    return sha256(raw.encode()).hexdigest()


def csrf(raw):
    return digest("csrf:" + raw)


def valid_password(admin, password):
    try:
        valid = HASHER.verify(admin.password_hash if admin else DUMMY, password)
        return bool(valid and admin and admin.is_active)
    except (VerificationError, InvalidHashError):
        return False


def require_admin(request: Request, db: Session = Depends(get_db),
                  x_csrf_token: str | None = Header(None, description="La modificări, folosește csrf_token din răspunsul de autentificare.")):
    raw = request.cookies.get(COOKIE, "")
    row = db.execute(select(Admin, AdminSession).join(AdminSession).where(
        Admin.is_active.is_(True), AdminSession.expires_at > now(),
        AdminSession.token_hash == digest(raw))).first()
    if not row:
        raise HTTPException(401, "Autentificare necesară.")
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        supplied = x_csrf_token or ""
        if not compare_digest(supplied.encode(), csrf(raw).encode()):
            raise HTTPException(403, "Cod de protecție invalid.")
    return row
