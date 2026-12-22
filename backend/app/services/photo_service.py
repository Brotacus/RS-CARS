import logging
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from PIL import Image, ImageOps

from ..database import now
from ..models import CarPhoto
from .car_service import begin_write, get_car

MAX_BYTES = 15 * 1024 * 1024
MAX_PHOTOS = 30
FORMATS = {"JPEG": (".jpg", ".jpeg"), "PNG": (".png",), "WEBP": (".webp",)}


def clean_files(root, photos):
    for photo in photos:
        for folder, filename in (("cars", photo.filename), ("thumbnails", photo.thumbnail)):
            try:
                (root / folder / filename).unlink(missing_ok=True)
            except OSError:
                logging.exception("Nu s-a putut șterge fotografia %s", filename)


def convert(upload, root, photo):
    if upload.size is None or upload.size > MAX_BYTES:
        raise HTTPException(413, "Fiecare fotografie poate avea cel mult 15 MB.")
    try:
        with Image.open(upload.file, formats=list(FORMATS)) as source:
            if (source.width * source.height > 32_000_000 or getattr(source, "is_animated", False)
                    or Path(upload.filename or "").suffix.lower() not in FORMATS[source.format]
                    or upload.content_type != Image.MIME[source.format]):
                raise ValueError()
            source.load()
            image = ImageOps.exif_transpose(source).convert("RGB")
            image.info.clear()
    except (ValueError, KeyError, SyntaxError, OSError, Image.DecompressionBombError):
        raise HTTPException(422, "Imagine invalidă. Alege JPEG, PNG sau WebP static, maximum 32 MP.") from None
    image.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
    image.save(root / "cars" / photo.filename, "WEBP", quality=85)
    image.thumbnail((640, 640), Image.Resampling.LANCZOS)
    image.save(root / "thumbnails" / photo.thumbnail, "WEBP", quality=78)


def add_photos(db, car_id, files, root):
    if len(get_car(db, car_id).photos) + len(files) > MAX_PHOTOS:
        raise HTTPException(422, "Maximum 30 de fotografii pe autoturism.")
    # Nu ținem blocată baza de date pe durata compresiei.
    db.expire_all()
    new = []
    try:
        for upload in files:
            filename = uuid4().hex + ".webp"
            photo = CarPhoto(filename=filename, thumbnail=filename)
            new.append(photo)
            convert(upload, root, photo)
        begin_write(db)
        car = get_car(db, car_id)
        if len(car.photos) + len(new) > MAX_PHOTOS:
            raise HTTPException(422, "Maximum 30 de fotografii pe autoturism.")
        for photo in new:
            photo.position = len(car.photos)
            photo.is_main = not car.photos
            car.photos.append(photo)
        car.updated_at = now()
        db.commit()
    except Exception:
        clean_files(root, new)
        db.rollback()
        raise
    return car.photos
