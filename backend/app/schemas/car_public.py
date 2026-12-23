from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .feature import FeatureView
from .photo import PhotoView

Status = Literal["available", "reserved", "sold", "coming_soon"]


class Card(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    make: str
    model: str
    version: str
    year: int
    mileage: int
    price_cents: int
    vat_deductible: bool
    fuel: str
    gearbox: str
    power_hp: int
    body_type: str
    status: Status
    featured: bool
    is_demo: bool
    main_photo: PhotoView | None


class CarDetails(Card):
    first_registration: str | None
    owner_count: int | None
    country_of_origin: str | None
    registered: bool | None
    drivetrain: str
    engine_capacity: int | None
    color: str
    seats: int
    emission_standard: str
    description: str
    tiktok_url: str | None
    photos: list[PhotoView]
    features: list[FeatureView]


class Page[T](BaseModel):
    items: list[T]
    page: int
    page_size: int
    total: int
    pages: int


class Filters(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, str_max_length=100)
    q: str = ""
    make: str = ""
    model: str = ""
    fuel: str = ""
    gearbox: str = ""
    body_type: str = ""
    status: Status | None = None
    featured: bool | None = None
    price_min: int | None = Field(None, ge=0, le=100_000_000, description="Euro")
    price_max: int | None = Field(None, ge=0, le=100_000_000, description="Euro")
    year_min: int | None = Field(None, ge=1886, le=2200)
    year_max: int | None = Field(None, ge=1886, le=2200)
    mileage_min: int | None = Field(None, ge=0, le=10_000_000)
    mileage_max: int | None = Field(None, ge=0, le=10_000_000)
    sort: Literal["newest", "price_asc", "price_desc"] = "newest"
    page: int = Field(1, ge=1, le=1_000_000)
    page_size: int = Field(12, ge=1, le=60)

    @model_validator(mode="after")
    def limits(self):
        for key in ("price", "year", "mileage"):
            low, high = getattr(self, key+"_min"), getattr(self, key+"_max")
            if low is not None and high is not None and low > high:
                raise ValueError("Interval invalid.")
        return self
