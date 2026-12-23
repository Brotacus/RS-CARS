import mimetypes
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from .config import ROOT, Settings
from .database import get_db, make_engine, migrate
from .routers import admin_cars, admin_photos, auth, dashboard, public_cars, seo, listings
from .seed import seed_features
from .services.security import require_admin
from .setup import bootstrap_admin


def create_app(settings: Settings | None = None):
    # Windows may have no registered MIME type for the generated photos.
    mimetypes.add_type("image/webp", ".webp")
    cfg = settings or Settings()

    @asynccontextmanager
    async def lifespan(app):
        engine = make_engine(cfg.db_path)
        app.state.engine = engine
        try:
            migrate(engine)
            for folder in ("cars", "thumbnails"):
                (cfg.uploads / folder).mkdir(parents=True, exist_ok=True)
            with Session(engine) as db:
                seed_features(db)
                bootstrap_admin(db, cfg)
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="RS CARS · API", version="1.0", lifespan=lifespan,
                  openapi_url="/openapi.json" if cfg.docs_enabled else None, redoc_url=None)
    app.state.settings = cfg

    @app.middleware("http")
    async def protect(request: Request, call_next):
        private = request.url.path.startswith(("/api/admin", "/api/auth"))
        if private and request.method not in ("GET", "HEAD", "OPTIONS"):
            origin = request.headers.get("origin")
            if origin and origin != cfg.site_url:
                return JSONResponse({"detail": "Origine nepermisă."}, status_code=403)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        if private:
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        # Nu reflectăm în răspuns parole, valori trimise sau mesaje interne.
        errors = []
        for error in exc.errors():
            loc = error["loc"]
            field = str(loc[1]) if len(loc) > 1 and loc[0] == "body" else None
            reason = error.get("ctx", {}).get("error")
            message = str(reason) if isinstance(reason, ValueError) and str(reason).startswith(
                ("Seria VIN", "Elimină seria", "Link TikTok", "Interval invalid")) else "Valoare invalidă sau lipsă."
            errors.append({"field": field, "message": message})
        return JSONResponse({"detail": "Verifică datele introduse.", "errors": errors}, status_code=422)

    @app.get("/api/health", summary="Starea serviciului")
    def health(db: Session = Depends(get_db)):
        db.execute(text("SELECT 1"))
        return {"status": "ok"}

    app.include_router(public_cars.router)
    app.include_router(auth.router)
    private = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])
    private.include_router(admin_cars.router)
    private.include_router(admin_photos.router)
    private.include_router(listings.router)
    private.include_router(dashboard.router)
    app.include_router(private)
    app.include_router(seo.router)
    for folder in ("cars", "thumbnails"):
        app.mount("/uploads/" + folder, StaticFiles(directory=cfg.uploads / folder, check_dir=False))
    dist = ROOT.parent / "frontend" / "dist"
    if (dist / "index.html").is_file():
        @app.get("/admin", include_in_schema=False)
        @app.get("/admin/{path:path}", include_in_schema=False)
        def admin_ui():
            return FileResponse(dist / "index.html", headers={
                "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY"
            })

        for folder in ("assets", "images"):
            app.mount("/" + folder, StaticFiles(directory=dist / folder))

        @app.get("/{path:path}", include_in_schema=False)
        def unknown(path: str):
            if path.split("/")[0] in ("api", "uploads", "docs", "openapi.json"):
                return JSONResponse({"detail": "Resursa nu există."}, status_code=404)
            return seo.missing(cfg.site_url)
    return app


app = create_app()
