from typing import List, Optional
from fastapi import FastAPI, APIRouter, Response,HTTPException, status, Depends
from sqlmodel import select
from .. import database, models, utils, oauth2


router = APIRouter(
    prefix = "/users",
    tags=['User']
)

@router.get("/{id}", response_model=models.UserResponse)
def get_a_user(db:database.SessionLocal,id : int, current_user = Depends(oauth2.get_current_user)):
    user = db.get(models.User, id)

    if user == None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User not found")
    
    return user

@router.post("/",status_code = status.HTTP_201_CREATED, response_model= models.UserResponse)
def createUser(db: database.SessionLocal, user_data: models.UserCreate, current_user = Depends(oauth2.get_current_user)):
    
    user = models.User(owner_id=current_user.id, **user_data.model_dump())

    db.add(user)
    db.commit()
    db.refresh(user)

    return user