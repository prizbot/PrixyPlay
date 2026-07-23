from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=20)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    email: str
    games_played: int
    wins: int
    losses: int
    created_at: datetime

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RoomCreate(BaseModel):
    game_type: str = "bingo"


class RoomOut(BaseModel):
    id: str
    code: str
    game_type: str
    status: str
    host_id: str

    class Config:
        from_attributes = True


class RoomJoin(BaseModel):
    code: str
