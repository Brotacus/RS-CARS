from alembic import context
from app import models
from app.config import Settings
from app.database import Base, make_engine

config = context.config
engine = config.attributes.get("engine") or make_engine(Settings().db_path)
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
