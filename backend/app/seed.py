"""Date de referință și anunțuri demonstrative opționale."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import Settings
from .database import make_engine, migrate
from .models import Car, Feature
from .schemas.car_admin import CarInput
from .services.car_service import save_car

FEATURES = {
    "Confort": ["Climatizare automată", "Scaune încălzite", "Scaune ventilate", "Volan încălzit",
                "Tapițerie din piele", "Acces fără cheie", "Pilot automat"],
    "Siguranță": ["ABS", "ESP", "ISOFIX", "Asistență la menținerea benzii", "Cameră 360°",
                  "Senzori de parcare", "Frânare automată"],
    "Audio și conectivitate": ["Apple CarPlay", "Android Auto", "Bluetooth", "Navigație GPS",
                               "Sistem audio premium", "Încărcare wireless", "Ecran tactil"],
    "Exterior": ["Faruri LED", "Jante din aliaj", "Trapă panoramică", "Geamuri fumurii",
                 "Bare longitudinale", "Faruri adaptive", "Oglinzi rabatabile"],
    "Altele": ["Roată de rezervă", "Kit de reparație pentru anvelope", "Set de anvelope de iarnă"],
}

DEMOS = [
    ("BMW", "320d", "M Sport", 2020, 145000, 21900, 1995, 190, "Sedan", "Negru", "4x4", "available"),
    ("Audi", "A6", "S line", 2019, 167000, 24500, 1968, 204, "Sedan", "Gri", "Față", "reserved"),
    ("Volkswagen", "Passat", "Business", 2021, 125000, 18900, 1968, 150, "Break", "Alb", "Față", "available"),
    ("Mercedes-Benz", "C 220 d", "Avantgarde", 2020, 110000, 25900, 1950, 194, "Sedan", "Albastru", "Spate", "available"),
    ("Škoda", "Octavia", "Style", 2019, 152500, 14500, 1598, 115, "Liftback", "Roșu", "Față", "sold"),
    ("BMW", "X3", "xDrive", 2021, 98000, 32900, 1995, 190, "SUV", "Alb", "4x4", "coming_soon"),
]


def seed_features(db):
    existing = set(db.execute(select(Feature.category, Feature.name)).all())
    for category, names in FEATURES.items():
        for name in names:
            if (category, name) not in existing:
                db.add(Feature(category=category, name=name))
    db.commit()


def seed_demo(db):
    feature_ids = list(db.scalars(select(Feature.id).order_by(Feature.id)))
    for i, (make, model, version, year, km, price, cc, hp, body, color, drive, status) in enumerate(DEMOS):
        if db.scalar(select(Car.id).where(Car.is_demo, Car.make == make, Car.model == model)):
            continue
        data = CarInput(make=make, model=model, version=version, year=year, mileage=km,
            price_cents=price*100, engine_capacity=cc, power_hp=hp, body_type=body, color=color,
            drivetrain=drive, status=status, seats=5, fuel="Diesel", emission_standard="Euro 6",
            gearbox="Manuală" if i == 4 else "Automată", featured=i in (0, 2, 3),
            vat_deductible=i in (1, 2), feature_ids=feature_ids[i::4],
            description="DEMO — Exemplu fictiv pentru testarea catalogului. Nu este o ofertă comercială.")
        save_car(db, data, demo=True)
    db.commit()


if __name__ == "__main__":
    engine = make_engine(Settings().db_path)
    migrate(engine)
    with Session(engine) as db:
        seed_features(db)
        seed_demo(db)
        print("Catalogul DEMO este pregătit.")
