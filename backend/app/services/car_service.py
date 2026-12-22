import re
import unicodedata
from math import ceil
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import defer
from sqlalchemy.exc import IntegrityError

from ..database import now
from ..models import Car, Feature


def get_car(db, key):
    car = db.get(Car, key) if isinstance(key, int) else db.scalar(select(Car).where(Car.slug == key))
    if car is None:
        raise HTTPException(404, "Autoturismul nu a fost găsit.")
    return car


def begin_write(db):
    db.execute(text("BEGIN IMMEDIATE"))


def commit(db):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Date duplicate. Verifică seria VIN.") from None


def save_car(db, data, car=None, demo=False):
    features = list(db.scalars(select(Feature).where(Feature.id.in_(data.feature_ids))))
    if len(features) != len(data.feature_ids):
        raise HTTPException(422, "Dotări inexistente sau duplicate.")
    if car is None:
        car = Car(slug=uuid4().hex, is_demo=demo)
        db.add(car)
    for name, value in data.model_dump(exclude={"feature_ids"}).items():
        setattr(car, name, value)
    car.features = features
    car.updated_at = now()
    if car.id is None:
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Seria VIN există deja.") from None
        label = f"{car.make} {car.model} {car.version} {car.year}"
        ascii_text = unicodedata.normalize("NFKD", label).encode("ascii", "ignore").decode()
        car.slug = re.sub("[^a-z0-9]+", "-", ascii_text.lower()).strip("-") + f"-{car.id}"
    if car.vin and car.vin in car.slug.upper():
        raise HTTPException(422, "Seria VIN nu poate apărea în adresă.")
    return car


def catalog(db, filters, admin=False):
    stmt = select(Car)
    if not admin:
        stmt = stmt.options(defer(Car.vin, raiseload=True))
    if filters.q:
        label = Car.make + " " + Car.model + " " + Car.version
        match = label.icontains(filters.q, autoescape=True)
        if admin:
            match = or_(match, Car.vin.icontains(filters.q, autoescape=True))
        stmt = stmt.where(match)
    for key in ("make", "model", "fuel", "gearbox", "body_type", "status", "featured"):
        value = getattr(filters, key)
        if value is not None and value != "":
            stmt = stmt.where(getattr(Car, key) == value)
    for name, column, factor in (("price", Car.price_cents, 100), ("year", Car.year, 1),
                                 ("mileage", Car.mileage, 1)):
        lo, hi = getattr(filters, name+"_min"), getattr(filters, name+"_max")
        if lo is not None:
            stmt = stmt.where(column >= lo * factor)
        if hi is not None:
            stmt = stmt.where(column <= hi * factor)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    if filters.sort == "price_asc":
        stmt = stmt.order_by(Car.price_cents)
    elif filters.sort == "price_desc":
        stmt = stmt.order_by(Car.price_cents.desc())
    elif not admin:
        stmt = stmt.order_by(Car.status == "sold")
    size = filters.page_size
    stmt = stmt.order_by(Car.created_at.desc(), Car.id.desc()).offset((filters.page-1)*size).limit(size)
    return dict(items=db.scalars(stmt).all(), total=total, page=filters.page,
                page_size=size, pages=ceil(total / size))
