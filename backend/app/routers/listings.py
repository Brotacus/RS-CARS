"""Salvare unitară a formularului și a galeriei din interfața de administrare."""
from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from ..database import get_db
from ..models import CarPhoto
from ..schemas.car_admin import AdminView, CarInput
from ..services.car_service import begin_write, commit, get_car, save_car
from ..services.photo_service import MAX_BYTES, MAX_PHOTOS, clean_files, convert

router = APIRouter(tags=["Formular cu fotografii"])


class Listing(BaseModel):
    model_config = ConfigDict(extra="forbid")
    car: CarInput
    updated_at: datetime | None = None
    # ID existent sau null pentru fiecare fișier nou, în ordinea încărcării.
    order: list[int | None] = Field(max_length=MAX_PHOTOS)
    cover: int | None = None


def save_listing(db, root, car_id, data, files):
    if (data.order.count(None) != len(files) or
            (data.order and (data.cover is None or not 0 <= data.cover < len(data.order))) or
            (not data.order and data.cover is not None)):
        raise HTTPException(422, "Verifică ordinea fotografiilor și coperta.")
    fresh = []
    removed = []
    try:
        for upload in files:
            name = uuid4().hex + ".webp"
            fresh.append(CarPhoto(filename=name, thumbnail=name))
            convert(upload, root, fresh[-1])
        begin_write(db)
        car = get_car(db, car_id) if car_id is not None else None
        if car and car.updated_at != data.updated_at:
            raise HTTPException(409, "Anunțul a fost modificat între timp. Reîncarcă pagina înainte de editare.")
        stored = {p.id: p for p in car.photos} if car else {}
        ids = [i for i in data.order if i is not None]
        if len(set(ids)) != len(ids) or set(ids) - stored.keys():
            raise HTTPException(422, "Galeria conține fotografii necunoscute sau duplicate.")
        car = save_car(db, data.car, car)
        for key, photo in stored.items():
            if key not in ids:
                car.photos.remove(photo)
                removed.append(photo)
            else:
                photo.is_main = False
        db.flush()
        incoming = iter(fresh)
        ordered = [stored[i] if i is not None else next(incoming) for i in data.order]
        for position, photo in enumerate(ordered):
            photo.position = position
            photo.is_main = position == data.cover
        car.photos = ordered
        commit(db)
    except Exception:
        clean_files(root, fresh)
        db.rollback()
        raise
    clean_files(root, removed)
    return car


async def parse_listing(request, db, car_id=None):
    size = request.headers.get("content-length", "")
    if not size.isdecimal() or int(size) > MAX_PHOTOS * MAX_BYTES + 1024 * 1024:
        raise HTTPException(413, "Dimensiunea lotului este necunoscută sau prea mare.")
    async with request.form(max_files=MAX_PHOTOS, max_fields=1) as form:
        files = form.getlist("files")
        raw = form.get("data")
        if not isinstance(raw, str) or not all(isinstance(f, UploadFile) for f in files):
            raise HTTPException(422, "Formular incomplet.")
        try:
            data = Listing.model_validate_json(raw)
        except ValidationError as exc:
            errors = [{"loc": ("body", *e["loc"]), "ctx": e.get("ctx", {})} for e in exc.errors()]
            raise RequestValidationError(errors) from None
        return await run_in_threadpool(save_listing, db, request.app.state.settings.uploads, car_id, data, files)


@router.post("/listings", response_model=AdminView, status_code=201, summary="Adaugă anunț cu galerie")
async def create(request: Request, db: Session = Depends(get_db)):
    return await parse_listing(request, db)


@router.put("/listings/{car_id}", response_model=AdminView, summary="Actualizează anunț și galerie")
async def edit(car_id: int, request: Request, db: Session = Depends(get_db)):
    return await parse_listing(request, db, car_id)
