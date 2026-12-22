from secrets import token_urlsafe
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import setup
from app.config import Settings
from app.main import create_app
from app.models import Admin


def test_first_install(tmp_path, monkeypatch):
    path = tmp_path / ".env"
    (tmp_path / ".env.example").write_text("ADMIN_USERNAME=admin\nADMIN_PASSWORD_HASH=\n", encoding="utf-8")
    secret = token_urlsafe(27)

    def settings():
        return Settings(_env_file=path, db_path=tmp_path / "new.db", uploads=tmp_path / "pictures",
                        site_url="https://example.org", docs_enabled=False)

    monkeypatch.setattr(setup, "ROOT", tmp_path)
    monkeypatch.setattr(setup, "Settings", settings)
    monkeypatch.setattr("builtins.input", lambda _: "proprietar")
    monkeypatch.setattr(setup, "getpass", lambda _: secret)
    setup.main()
    assert secret not in path.read_text(encoding="utf-8")
    with pytest.raises(SystemExit, match="Există deja"):
        setup.main()
    with TestClient(create_app(settings()), base_url="https://example.org") as client:
        assert client.get("/docs").status_code == 404
        assert client.get("/openapi.json").status_code == 404
        assert client.get("/api/cars").json()["total"] == 0
        result = client.post("/api/auth/login", json={"username": "proprietar", "password": secret})
        assert result.status_code == 200 and "secure" in result.headers["set-cookie"].lower()
        assert client.get("/api/admin/dashboard").status_code == 200
        with Session(client.app.state.engine) as db:
            db.scalar(select(Admin)).is_active = False
            db.commit()
        assert client.get("/api/admin/dashboard").status_code == 401
