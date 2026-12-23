from typing import Annotated
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..config import SHOWROOM_ADDRESS, SHOWROOM_MAP
from ..database import get_db
from ..models import Car
from ..schemas.car_public import Card, CarDetails, Filters, Page
from ..services.car_service import catalog, get_car

router = APIRouter(prefix="/api", tags=["Catalog public"])


@router.get("/contact", summary="Date de contact")
def contact(request: Request):
    data = request.app.state.settings.model_dump(include={
        "phone", "phone_secondary", "whatsapp", "address", "opening_hours", "email"})
    if data["address"] == SHOWROOM_ADDRESS:
        data["location"] = SHOWROOM_MAP
    return data


@router.get("/cars", response_model=Page[Card], summary="Caută autoturisme")
def listing(filters: Annotated[Filters, Query()], db: Session = Depends(get_db)):
    return catalog(db, filters)


@router.get("/filters", summary="Opțiuni pentru filtre")
def options(make: str = "", db: Session = Depends(get_db)):
    result = {}
    for key in ("make", "model", "fuel", "gearbox", "body_type"):
        field = getattr(Car, key)
        stmt = select(field).distinct().order_by(field)
        if key == "model" and make:
            stmt = stmt.where(Car.make == make)
        result[key] = db.scalars(stmt).all()
    return result


@router.get("/cars/{slug}", response_model=CarDetails, summary="Detaliile autoturismului")
def details(slug: str, db: Session = Depends(get_db)):
    return get_car(db, slug)


@router.get("/cars/{slug}/similar", response_model=list[Card], summary="Mașini similare")
def similar(slug: str, db: Session = Depends(get_db)):
    car = get_car(db, slug)
    return db.scalars(select(Car).where(Car.id != car.id, Car.status != "sold",
        or_(Car.make == car.make, Car.body_type == car.body_type,
            Car.price_cents.between(car.price_cents * .8, car.price_cents * 1.2)))
        .order_by((Car.make == car.make).desc(), (Car.body_type == car.body_type).desc(),
                  func.abs(Car.price_cents - car.price_cents), Car.id.desc()).limit(4)).all()
