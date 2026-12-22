from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import now
from app.models import Admin, AdminSession, LoginAttempt
from app.services.security import COOKIE


def test_private_endpoints(client):
    paths = client.get("/openapi.json").json()["paths"]
    tested = 0
    for url, methods in paths.items():
        if url.startswith("/api/admin/"):
            for method in methods:
                path = url.replace("{car_id}", "1").replace("{photo_id}", "1")
                assert client.request(method, path, json={}).status_code == 401
                tested += 1
    assert tested >= 11
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/logout").status_code == 401


def test_auth_csrf_logout(client, credentials):
    login = credentials[0]
    assert client.post("/api/auth/login", json=login, headers={"Origin": "https://example.org"}).status_code == 403
    response = client.post("/api/auth/login", json=login)
    assert response.status_code == 200
    assert "httponly" in response.headers["set-cookie"].lower()
    assert "samesite=strict" in response.headers["set-cookie"].lower()
    assert client.get("/api/auth/me").json() == response.json()
    raw = client.cookies[COOKIE]
    with Session(client.app.state.engine) as db:
        encoded = db.scalar(select(Admin.password_hash))
        assert encoded.startswith("$argon2id$") and login["password"] not in encoded
        assert db.scalar(select(AdminSession.token_hash)) != raw
    assert client.post("/api/auth/logout").status_code == 403
    assert client.post("/api/admin/cars", json={}).status_code == 403
    headers = {"X-CSRF-Token": response.json()["csrf_token"]}
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    client.cookies.set(COOKIE, raw, path="/api")
    assert client.get("/api/auth/me").status_code == 401


def test_expiration(admin):
    with Session(admin.app.state.engine) as db:
        db.scalar(select(AdminSession)).expires_at = now() - timedelta(seconds=1)
        db.commit()
    assert admin.get("/api/admin/dashboard").status_code == 401


def test_limit(client, credentials):
    for i in range(5):
        r = client.post("/api/auth/login", json={"username": f"test{i}", "password": "incorect"})
        assert r.status_code == 401
    assert client.post("/api/auth/login", json=credentials[0]).status_code == 429
    with Session(client.app.state.engine) as db:
        for attempt in db.scalars(select(LoginAttempt)):
            attempt.attempted_at -= timedelta(minutes=16)
        db.commit()
    assert client.post("/api/auth/login", json=credentials[0]).status_code == 200
