from datetime import timedelta
from secrets import token_urlsafe
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..database import get_db, now
from ..models import Admin, AdminSession, LoginAttempt
from ..schemas.auth import Identity, Login
from ..services.rate_limit import reserve_attempt
from ..services.security import COOKIE, csrf, digest, require_admin, valid_password

router = APIRouter(prefix="/api/auth", tags=["Autentificare"])


@router.post("/login", response_model=Identity, summary="Autentificare administrator")
def login(data: Login, request: Request, response: Response, db: Session = Depends(get_db)):
    name = data.username.strip()
    ids = reserve_attempt(db, request.client.host if request.client else "-", name)
    admin = db.scalar(select(Admin).where(Admin.username == name))
    if not valid_password(admin, data.password.get_secret_value()):
        raise HTTPException(401, "Utilizator sau parolă incorectă.")
    token = token_urlsafe(32)
    db.execute(delete(LoginAttempt).where(LoginAttempt.id.in_(ids)))
    db.execute(delete(AdminSession).where((AdminSession.expires_at <= now()) |
        (AdminSession.token_hash == digest(request.cookies.get(COOKIE, "")))))
    db.add(AdminSession(admin_id=admin.id, token_hash=digest(token), expires_at=now()+timedelta(hours=8)))
    admin.last_login = now()
    db.commit()
    response.set_cookie(COOKIE, token, max_age=28800, httponly=True, samesite="strict",
                        secure=request.app.state.settings.site_url.startswith("https:"), path="/api")
    return Identity(username=admin.username, csrf_token=csrf(token))


@router.get("/me", response_model=Identity, summary="Verifică sesiunea")
def me(request: Request, row=Depends(require_admin)):
    return Identity(username=row[0].username, csrf_token=csrf(request.cookies[COOKIE]))


@router.post("/logout", status_code=204, summary="Deconectare")
def logout(response: Response, row=Depends(require_admin), db: Session = Depends(get_db)):
    db.delete(row[1])
    db.commit()
    response.delete_cookie(COOKIE, path="/api")
