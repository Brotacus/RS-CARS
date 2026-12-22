from pydantic import BaseModel, ConfigDict, Field


class PhotoView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    url: str
    thumbnail_url: str
    position: int
    is_main: bool


class Gallery(BaseModel):
    photo_ids: list[int] = Field(min_length=1, max_length=30)
    main_id: int
