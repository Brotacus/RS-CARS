from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from ..database import get_db, now
from ..schemas.photo import Gallery, PhotoView
from ..services.car_service import begin_write, get_car
from ..services.photo_service import MAX_BYTES, MAX_PHOTOS, add_photos, clean_files

router = APIRouter(prefix="/cars/{car_id}/photos", tags=["Fotografii"])
UPLOAD_SCHEMA = {"requestBody": {"required": True, "content": {"multipart/form-data": {
    "schema": {"type": "object", "required": ["files"], "properties": {
        "files": {"type": "array", "items": {"type": "string", "format": "binary"}}}}}}}}


@router.post("", response_model=list[PhotoView], status_code=201,
             summary="Încarcă fotografii", openapi_extra=UPLOAD_SCHEMA)
async def upload(car_id: int, request: Request, db: Session = Depends(get_db)):
    size = request.headers.get("content-length", "")
    if not size.isdecimal():
        raise HTTPException(411, "Lipsește dimensiunea cererii.")
    if int(size) > MAX_PHOTOS * MAX_BYTES + 1024 * 1024:
        raise HTTPException(413, "Lotul de fotografii este prea mare.")
    async with request.form(max_files=MAX_PHOTOS, max_fields=0) as form:
        files = form.getlist("files")
        if not files or not all(isinstance(item, UploadFile) for item in files):
            raise HTTPException(422, "Selectează fotografiile.")
        return await run_in_threadpool(add_photos, db, car_id, files, request.app.state.settings.uploads)


@router.put("", response_model=list[PhotoView], summary="Schimbă ordinea și fotografia principală")
def reorder(car_id: int, data: Gallery, db: Session = Depends(get_db)):
    begin_write(db)
    car = get_car(db, car_id)
    photos = {p.id: p for p in car.photos}
    if (len(data.photo_ids) != len(photos) or set(data.photo_ids) != photos.keys()
            or data.main_id not in photos):
        raise HTTPException(422, "Trimite toate fotografiile o singură dată și alege coperta.")
    for i, key in enumerate(data.photo_ids):
        photos[key].position = i
        photos[key].is_main = False
    db.flush()
    photos[data.main_id].is_main = True
    car.updated_at = now()
    db.commit()
    return [photos[key] for key in data.photo_ids]


@router.delete("/{photo_id}", status_code=204, summary="Șterge fotografia")
def remove(car_id: int, photo_id: int, request: Request, db: Session = Depends(get_db)):
    begin_write(db)
    car = get_car(db, car_id)
    photo = next((p for p in car.photos if p.id == photo_id), None)
    if not photo:
        raise HTTPException(404, "Fotografia nu există.")
    car.photos.remove(photo)
    db.flush()
    if car.photos and photo.is_main:
        car.photos[0].is_main = True
    for i, p in enumerate(car.photos):
        p.position = i
    car.updated_at = now()
    db.commit()
    clean_files(request.app.state.settings.uploads, [photo])
