from pydantic import BaseModel, Field, SecretStr


class Login(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: SecretStr = Field(min_length=1, max_length=256)


class Identity(BaseModel):
    username: str
    csrf_token: str
