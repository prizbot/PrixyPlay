from fastapi import APIRouter, Depends

from app.models import User
from app.schemas import UserOut
from app.auth.dependencies import get_current_user

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/profile", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
