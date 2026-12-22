from pydantic import BaseModel, ConfigDict


class FeatureView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    category: str
    name: str
