"""Server temporar pentru testele Playwright. Nu citește contul sau baza locală."""
import os
import sys
import secrets
import subprocess
import time
from threading import Thread
from tempfile import TemporaryDirectory
from pathlib import Path
import uvicorn
from sqlalchemy.orm import Session

from app.config import ROOT, Settings
from app.database import make_engine, migrate
from app.main import create_app
from app.seed import seed_demo, seed_features
from app.services.security import HASHER


if __name__ == "__main__":
    with TemporaryDirectory() as location:
        secret = secrets.token_urlsafe(24)
        cfg = Settings(_env_file=None, db_path=Path(location)/"ui.db", uploads=Path(location)/"images",
                       admin_username="tester", admin_password_hash=HASHER.hash(secret))
        engine = make_engine(cfg.db_path)
        migrate(engine)
        with Session(engine) as db:
            seed_features(db)
            seed_demo(db)
        engine.dispose()
        server = uvicorn.Server(uvicorn.Config(create_app(cfg), host="127.0.0.1", port=0,
                                               proxy_headers=False, log_level="warning"))
        thread = Thread(target=server.run, daemon=True)
        thread.start()
        try:
            for _ in range(150):
                if server.started:
                    break
                time.sleep(0.1)
            if not server.started:
                raise RuntimeError("Serverul de test nu a pornit.")
            port = server.servers[0].sockets[0].getsockname()[1]
            cfg.site_url = f"http://127.0.0.1:{port}"
            env = dict(os.environ, RS_E2E_URL=cfg.site_url, RS_E2E_SECRET=secret)
            result = subprocess.run(["node", "node_modules/@playwright/test/cli.js", "test", *sys.argv[1:]],
                                    cwd=ROOT.parent / "frontend", env=env)
            raise SystemExit(result.returncode)
        finally:
            server.should_exit = True
            thread.join(10)
