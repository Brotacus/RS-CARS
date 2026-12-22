from secrets import token_urlsafe
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.services.security import HASHER


@pytest.fixture(scope="session")
def credentials():
    password = token_urlsafe(24)
    return {"username": "admin", "password": password}, HASHER.hash(password)


@pytest.fixture()
def client(tmp_path, credentials):
    cfg = Settings(_env_file=None, db_path=tmp_path / "test.db", uploads=tmp_path / "uploads",
                   admin_password_hash=credentials[1], admin_username="admin", docs_enabled=True,
                   site_url="http://127.0.0.1:8000")
    with TestClient(create_app(cfg)) as c:
        yield c


@pytest.fixture()
def admin(client, credentials):
    res = client.post("/api/auth/login", json=credentials[0])
    assert res.status_code == 200
    client.headers["X-CSRF-Token"] = res.json()["csrf_token"]
    return client


@pytest.fixture()
def car():
    return dict(make="Dacia", model="Duster", version="Prestige", year=2021, mileage=42000,
                price_cents=1525050, vat_deductible=True, gearbox="Manuală", fuel="Benzină",
                drivetrain="4x4", engine_capacity=1332, power_hp=150, body_type="SUV",
                color="Alb", seats=5, emission_standard="Euro 6", vin="UU1HSDAC123456789",
                feature_ids=[1, 3], description="Întreținută în service autorizat.")
