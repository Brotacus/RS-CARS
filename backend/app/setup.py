"""Configurarea locală a contului inițial."""
from getpass import getpass
from shutil import copyfile
from dotenv import set_key
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import ROOT, Settings
from .database import make_engine, migrate
from .models import Admin
from .services.security import HASHER


def bootstrap_admin(db, settings):
    encoded = settings.admin_password_hash.get_secret_value()
    if not encoded or db.scalar(select(Admin.id).limit(1)) is not None:
        return
    if not encoded.startswith("$argon2id$") or not 1 <= len(settings.admin_username.strip()) <= 80:
        raise ValueError("Verifică ADMIN_USERNAME și ADMIN_PASSWORD_HASH din .env.")
    HASHER.check_needs_rehash(encoded)
    db.add(Admin(username=settings.admin_username.strip(), password_hash=encoded))
    db.commit()


def main():
    path = ROOT / ".env"
    if not path.exists():
        copyfile(ROOT / ".env.example", path)
    settings = Settings()
    engine = make_engine(settings.db_path)
    migrate(engine)
    with Session(engine) as db:
        if db.scalar(select(Admin.id).limit(1)) is not None:
            raise SystemExit("Există deja un administrator. Contul a rămas neschimbat.")
        if not settings.admin_password_hash.get_secret_value():
            username = input("Nume utilizator [admin]: ").strip() or "admin"
            if len(username) > 80 or not username.isprintable():
                raise SystemExit("Nume de utilizator invalid.")
            password = getpass("Parolă (12–256 de caractere): ")
            if not 12 <= len(password) <= 256 or password != getpass("Repetă parola: "):
                raise SystemExit("Parolele diferă sau lungimea este incorectă.")
            set_key(str(path), "ADMIN_USERNAME", username)
            set_key(str(path), "ADMIN_PASSWORD_HASH", HASHER.hash(password))
        bootstrap_admin(db, Settings())
    print("Administrator creat. Parola nu a fost salvată în clar.")


if __name__ == "__main__":
    main()
