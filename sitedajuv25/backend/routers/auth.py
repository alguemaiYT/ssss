from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import User
from db.schemas import LoginRequest, LoginResponse
from utils.security import verify_password, create_access_token
from datetime import timedelta

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == request.username.lower()).first()

    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario ou senha invalidos",
        )

    token = create_access_token(
        data={
            "sub": user.username,
            "role": user.role,
            "name": user.name,
            "jurado_id": user.jurado_id,
        },
        expires_delta=timedelta(hours=1),
    )

    return {
        "success": True,
        "token": token,
        "user": {
            "username": user.username,
            "role": user.role,
            "name": user.name,
            "juradoId": user.jurado_id,
        },
    }


@router.post("/logout")
def logout():
    return {"success": True, "message": "Logout realizado com sucesso"}
