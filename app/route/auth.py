from fastapi import FastAPI, APIRouter, HTTPException, status, Depends
from sqlmodel import select
from .. import models, database, oauth2, utils
from fastapi.security.oauth2 import OAuth2PasswordRequestForm

router = APIRouter(
    tags=["Authorization"]
)

@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=models.UserResponse)
def Register(user_data: models.UserCreate, db: database.SessionLocal):  # type: ignore
    existing = db.exec(select(models.User).where(models.User.email == user_data.email)).first()

    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="An account with this email already exists.")

    user = models.User(email=user_data.email, password=utils.hash(user_data.password))

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post("/login", response_model=models.Token)
def Login(db:database.SessionLocal,user_data: OAuth2PasswordRequestForm = Depends()): # type: ignore
    user= db.exec(select(models.User).where(models.User.email == user_data.username)).first()

    if not user:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid credentials.")
    
    if not utils.verify(user_data.password, user.password):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid Credentials.")

    access_token = oauth2.create_access_token({"user_id" : user.id, "email" : user.email})

    return {"access_token" : access_token, "token_type" : "bearer"}

