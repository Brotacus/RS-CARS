"""Previzualizare Windows a catalogului în rețeaua locală, fără rute de administrare."""
from contextlib import asynccontextmanager
from ipaddress import IPv4Interface, IPv4Network, ip_address
import mimetypes
import sqlite3
import subprocess

from fastapi import FastAPI, Request, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import create_engine
import uvicorn

from .config import ROOT, Settings
from .routers import public_cars, seo

PORT = 8080
LOCAL = tuple(map(IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))


def find_network():
    script = """
    Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
        ForEach-Object { $_.IPv4Address } |
        ForEach-Object { "$($_.IPAddress)/$($_.PrefixLength)" }
    """
    result = subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script],
                            capture_output=True, timeout=30, check=True)
    choices = []
    for line in result.stdout.decode("ascii").splitlines():
        if line.strip():
            address = IPv4Interface(line.strip())
            if any(address.network.subnet_of(block) for block in LOCAL):
                choices.append(address)
    if not choices:
        raise SystemExit("Nu am găsit o adresă locală. Verifică legătura cu routerul.")
    if len(choices) == 1:
        return choices[0]
    for i, choice in enumerate(choices, 1):
        print(f"{i}. {choice.ip}")
    while True:
        index = input("Alege numărul adresei din rețeaua telefonului: ").strip()
        if index.isdecimal() and 1 <= int(index) <= len(choices):
            return choices[int(index) - 1]


def create_preview(cfg, address):
    dist = ROOT.parent / "frontend" / "dist"
    if not (dist / "index.html").is_file() or not cfg.db_path.is_file():
        raise SystemExit("Lipsește interfața compilată sau baza de date. Verifică instalarea din README.md.")
    mimetypes.add_type("image/webp", ".webp")
    uri = cfg.db_path.resolve().as_uri() + "?mode=ro"

    @asynccontextmanager
    async def lifespan(app):
        engine = create_engine("sqlite://", creator=lambda: sqlite3.connect(
            uri, uri=True, check_same_thread=False))
        app.state.engine = engine
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(lifespan=lifespan, openapi_url=None, docs_url=None, redoc_url=None)
    app.state.settings = cfg

    @app.middleware("http")
    async def local_only(request: Request, call_next):
        if not request.client or ip_address(request.client.host) not in address.network:
            return Response(status_code=403)
        if request.headers.get("host") != f"{address.ip}:{PORT}":
            return Response(status_code=400)
        if request.method not in {"GET", "HEAD"}:
            return Response(status_code=405)
        response = await call_next(request)
        response.headers["X-Robots-Tag"] = "noindex"
        return response

    app.include_router(public_cars.router)
    app.include_router(seo.router)
    for folder in ("assets", "images"):
        app.mount("/" + folder, StaticFiles(directory=dist / folder))
    for folder in ("cars", "thumbnails"):
        app.mount("/uploads/" + folder, StaticFiles(directory=cfg.uploads / folder, check_dir=False))
    return app


if __name__ == "__main__":
    print("RS CARS · Caut adresa rețelei locale…", flush=True)
    lan = find_network()
    preview = create_preview(Settings(), lan)
    print(f"Pe telefon, conectează-te la același router și deschide http://{lan.ip}:{PORT}/")
    print("Catalogul este vizibil în rețeaua locală. Pentru oprire apasă Ctrl+C.", flush=True)
    uvicorn.run(preview, host=str(lan.ip), port=PORT, proxy_headers=False, access_log=False)
