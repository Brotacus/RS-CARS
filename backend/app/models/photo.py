from datetime import datetime
from sqlalchemy import ForeignKey, Index, text
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base, now


class CarPhoto(Base):
    __tablename__ = "car_photos"
    __table_args__ = (Index("one_main_photo", "car_id", unique=True, sqlite_where=text("is_main = 1")),)
    id: Mapped[int] = mapped_column(primary_key=True)
    car_id: Mapped[int] = mapped_column(ForeignKey("cars.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(unique=True)
    thumbnail: Mapped[str]
    position: Mapped[int]
    is_main: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=now)

    @property
    def url(self):
        return "/uploads/cars/" + self.filename

    @property
    def thumbnail_url(self):
        return "/uploads/thumbnails/" + self.thumbnail
