from datetime import datetime
from sqlalchemy import CheckConstraint, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..database import Base, now
from .feature import Feature, car_features
from .photo import CarPhoto


class Car(Base):
    __tablename__ = "cars"
    __table_args__ = (
        CheckConstraint("status IN ('available','reserved','sold','coming_soon')"),
        CheckConstraint("price_cents >= 0 AND mileage >= 0"),
        Index("ix_make_model", "make", "model"),
        {"sqlite_autoincrement": True},
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(unique=True)
    make: Mapped[str]
    model: Mapped[str]
    version: Mapped[str] = mapped_column(default="")
    year: Mapped[int] = mapped_column(index=True)
    first_registration: Mapped[str | None] = mapped_column(String(7))
    owner_count: Mapped[int | None]
    country_of_origin: Mapped[str | None] = mapped_column(String(80))
    registered: Mapped[bool | None]
    mileage: Mapped[int] = mapped_column(index=True)
    price_cents: Mapped[int] = mapped_column(index=True)
    vat_deductible: Mapped[bool] = mapped_column(default=False)
    fuel: Mapped[str]
    gearbox: Mapped[str]
    drivetrain: Mapped[str]
    engine_capacity: Mapped[int | None]
    power_hp: Mapped[int]
    body_type: Mapped[str]
    color: Mapped[str]
    seats: Mapped[int]
    emission_standard: Mapped[str]
    vin: Mapped[str | None] = mapped_column(unique=True)
    description: Mapped[str] = mapped_column(default="")
    status: Mapped[str] = mapped_column(default="available", index=True)
    featured: Mapped[bool] = mapped_column(default=False)
    tiktok_url: Mapped[str | None]
    is_demo: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=now, index=True)
    updated_at: Mapped[datetime] = mapped_column(default=now, onupdate=now)
    photos: Mapped[list[CarPhoto]] = relationship(order_by=CarPhoto.position,
        cascade="all, delete-orphan", lazy="selectin")
    features: Mapped[list[Feature]] = relationship(secondary=car_features,
        order_by=(Feature.category, Feature.name), lazy="selectin")

    @property
    def main_photo(self):
        return next((p for p in self.photos if p.is_main), None)
