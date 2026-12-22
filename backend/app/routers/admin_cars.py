from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Feature
from ..schemas.car_admin import AdminView, CarInput, StatusUpdate
from ..schemas.car_public import Filters, Page
from ..schemas.feature import FeatureView
from ..services.car_service import begin_write, catalog, commit, get_car, save_car
from ..services.photo_service import clean_files

router = APIRouter(tags=["Administrare autoturisme"])


@router.get("/features", response_model=list[FeatureView], summary="Lista dotărilor")
def features(db: Session = Depends(get_db)):
    return db.scalars(select(Feature).order_by(Feature.category, Feature.name)).all()


@router.get("/cars", response_model=Page[AdminView], summary="Caută în toate anunțurile")
def listing(filters: Annotated[Filters, Query()], db: Session = Depends(get_db)):
    return catalog(db, filters, admin=True)


@router.post("/search", response_model=Page[AdminView], summary="Caută fără a include seria VIN în URL")
def search(filters: Filters, db: Session = Depends(get_db)):
    return catalog(db, filters, admin=True)


@router.get("/cars/{car_id}", response_model=AdminView, summary="Date pentru editare")
def detail(car_id: int, db: Session = Depends(get_db)):
    return get_car(db, car_id)


@router.post("/cars", response_model=AdminView, status_code=201, summary="Adaugă autoturism")
def create(data: CarInput, db: Session = Depends(get_db)):
    begin_write(db)
    car = save_car(db, data)
    commit(db)
    return car


@router.put("/cars/{car_id}", response_model=AdminView, summary="Editează autoturism")
def edit(car_id: int, data: CarInput, db: Session = Depends(get_db)):
    begin_write(db)
    car = save_car(db, data, get_car(db, car_id))
    commit(db)
    return car


@router.patch("/cars/{car_id}/status", response_model=AdminView, summary="Schimbă starea")
def status(car_id: int, data: StatusUpdate, db: Session = Depends(get_db)):
    begin_write(db)
    car = get_car(db, car_id)
    car.status = data.status
    commit(db)
    return car


@router.delete("/cars/{car_id}", status_code=204, summary="Șterge autoturismul și fotografiile")
def remove(car_id: int, request: Request, confirm: bool, db: Session = Depends(get_db)):
    if not confirm:
        raise HTTPException(400, "Confirmă ștergerea autoturismului.")
    begin_write(db)
    car = get_car(db, car_id)
    photos = list(car.photos)
    db.delete(car)
    commit(db)
    clean_files(request.app.state.settings.uploads, photos)
