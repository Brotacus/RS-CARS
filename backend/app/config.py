from pathlib import Path
from urllib.parse import urlsplit

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[1]
SHOWROOM_ADDRESS = "Str. Ana Argeseanu 2, 237410 Slătioara, Județul Olt, România"
SHOWROOM_MAP = {
    "name": "RS Auto Rulate",
    "url": "https://maps.app.goo.gl/dmTNkeDmWobAemkC9",
    "cid": "1002073717191673569",
    "coordinates": "44.3920196,24.3232767",
}


class Settings(BaseSettings):
    # Older installs have blank contact values in .env. Use the defaults below.
    model_config = SettingsConfigDict(env_file=ROOT / ".env", env_file_encoding="utf-8",
                                      env_ignore_empty=True)
    site_url: str = "http://127.0.0.1:8000"
    docs_enabled: bool = False
    admin_username: str = "admin"
    admin_password_hash: SecretStr = SecretStr("")
    db_path: Path = ROOT / "data" / "rs_cars.db"
    uploads: Path = ROOT / "uploads"
    phone: str = "0721 453 376"
    phone_secondary: str = "0743 333 327"
    whatsapp: str = "+40743333327"
    address: str = SHOWROOM_ADDRESS
    opening_hours: str = ""
    email: str = ""

    @field_validator("site_url")
    @classmethod
    def validate_origin(cls, value):
        url = urlsplit(value)
        if (url.scheme not in ("http", "https") or not url.hostname or url.username
                or url.path.strip("/") or url.query or url.fragment):
            raise ValueError("SITE_URL trebuie să conțină doar originea site-ului.")
        if url.scheme == "http" and url.hostname not in ("localhost", "127.0.0.1", "::1"):
            raise ValueError("Configurează HTTPS pentru domeniul public.")
        return value.rstrip("/")
