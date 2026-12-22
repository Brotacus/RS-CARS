from sqlalchemy import Column, ForeignKey, Table, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base

car_features = Table(
    "car_features", Base.metadata,
    Column("car_id", ForeignKey("cars.id", ondelete="CASCADE"), primary_key=True),
    Column("feature_id", ForeignKey("features.id", ondelete="CASCADE"), primary_key=True),
)


class Feature(Base):
    __tablename__ = "features"
    __table_args__ = (UniqueConstraint("category", "name"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    category: Mapped[str]
