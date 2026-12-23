from datetime import datetime
import re
from typing import Annotated
from urllib.parse import urlsplit, unquote
from pydantic import BaseModel, ConfigDict, Field, ValidationInfo, field_validator, model_validator

from .car_public import CarDetails, Status

Label = Annotated[str, Field(min_length=1, max_length=80)]


class AdminView(CarDetails):
    vin: str | None
    created_at: datetime
    updated_at: datetime


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Status


class CarInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    make: Label
    model: Label
    version: str = Field("", max_length=140)
    year: int = Field(ge=1886, le=datetime.now().year + 1)
    first_registration: str | None = Field(None, pattern=r"^[0-9]{4}-(0[1-9]|1[0-2])$",
                                           description="Anul și luna, în format AAAA-LL")
    owner_count: int | None = Field(None, ge=0, le=2147483647)
    country_of_origin: Label | None = None
    registered: bool | None = None
    mileage: int = Field(ge=0, le=10_000_000)
    price_cents: int = Field(ge=0, le=10_000_000_000)
    vat_deductible: bool = False
    fuel: Label
    gearbox: Label
    drivetrain: Label
    engine_capacity: int | None = Field(None, ge=1, le=30000)
    power_hp: int = Field(ge=1, le=5000)
    body_type: Label
    color: Label
    seats: int = Field(ge=1, le=100)
    emission_standard: Label
    vin: str | None = None
    description: str = Field("", max_length=12000)
    status: Status = "available"
    featured: bool = False
    tiktok_url: str | None = Field(None, max_length=1024)
    feature_ids: list[int] = Field(default_factory=list, max_length=200)

    @field_validator("first_registration")
    @classmethod
    def validate_registration(cls, value, info: ValidationInfo):
        if value is not None and not info.data.get("year", 1886) <= int(value[:4]) <= datetime.now().year:
            raise ValueError("Anul primei înmatriculări este invalid.")
        if value is not None and value > datetime.now().strftime("%Y-%m"):
            raise ValueError("Data primei înmatriculări nu poate fi în viitor.")
        return value

    @field_validator("vin")
    @classmethod
    def validate_vin(cls, value):
        if not value:
            return None
        if not re.fullmatch("[A-HJ-NPR-Za-hj-npr-z0-9]{17}", value):
            raise ValueError("Seria VIN trebuie să aibă 17 caractere valide.")
        return value.upper()

    @field_validator("tiktok_url")
    @classmethod
    def validate_tiktok(cls, value):
        if not value:
            return None
        url = urlsplit(value)
        if url.scheme != "https" or url.netloc.lower() not in {
                "tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com", "m.tiktok.com"}:
            raise ValueError("Link TikTok invalid.")
        return value

    @model_validator(mode="after")
    def check_public_text(self):
        for value in self.model_dump(exclude={"vin"}).values():
            if isinstance(value, str) and self.vin and self.vin in unquote(value).upper():
                raise ValueError("Elimină seria VIN din câmpurile publice.")
        return self
