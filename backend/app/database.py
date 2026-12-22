from datetime import datetime, timezone

from alembic import command
from alembic.config import Config
from fastapi import Request
from sqlalchemy import URL, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session

from .config import ROOT


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Base(DeclarativeBase):
    pass


def make_engine(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(path)),
                           connect_args={"check_same_thread": False, "timeout": 20})

    @event.listens_for(engine, "connect")
    def enable_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    return engine


def migrate(engine):
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "alembic").replace("%", "%%"))
    config.attributes["engine"] = engine
    command.upgrade(config, "head")


def get_db(request: Request):
    with Session(request.app.state.engine, expire_on_commit=False) as db:
        yield db
