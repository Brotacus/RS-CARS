from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Car

router = APIRouter(tags=["Panou general"])


@router.get("/dashboard", summary="Statistici pe stări")
def dashboard(db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Car.status, func.count()).group_by(Car.status)).all())
    return {key: counts.get(key, 0) for key in ("available", "reserved", "sold", "coming_soon")}
