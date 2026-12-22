from datetime import timedelta
from hashlib import sha256
from fastapi import HTTPException
from sqlalchemy import delete, func, select, text

from ..database import now
from ..models import LoginAttempt


def reserve_attempt(db, ip, username):
    # Rezervarea se face atomic, înainte de verificarea costisitoare a parolei.
    db.execute(text("BEGIN IMMEDIATE"))
    db.execute(delete(LoginAttempt).where(LoginAttempt.attempted_at <= now() - timedelta(minutes=15)))
    keys = [sha256(s.encode()).hexdigest() for s in ("ip:" + ip, "user:" + username.casefold())]
    counts = db.scalars(select(func.count()).select_from(LoginAttempt)
        .where(LoginAttempt.identifier.in_(keys)).group_by(LoginAttempt.identifier))
    if any(n >= 5 for n in counts):
        db.rollback()
        raise HTTPException(429, "Prea multe încercări. Încearcă din nou în 15 minute.",
                            headers={"Retry-After": "900"})
    rows = [LoginAttempt(identifier=key) for key in keys]
    db.add_all(rows)
    db.commit()
    return [row.id for row in rows]
