from fastapi import APIRouter, status, HTTPException, Depends, Response
from sqlmodel import select
from .. import models, oauth2, utils
from .. database import SessionLocal

router = APIRouter(
    prefix="/users",
    tags=['user']
)

@router.get("/{id}", response_model=models.UserResponse)
def get_user(id:int, db:SessionLocal, current_user = Depends(oauth2.get_current_user)):
    user=db.get(models.User, id)

    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User with id {id} not found")
    
    return user

@router.post("/", response_model= models.UserResponse,status_code=status.HTTP_201_CREATED)
def create_user(db:SessionLocal, user_data: models.UserCreate):
    user_data.password = utils.hash(user_data.password)

    user = models.User.model_validate(user_data)

    existing_user = db.exec(select(models.User).where(models.User.email == user_data.email)).first()
    if existing_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(id:int, db:SessionLocal, current_user=Depends(oauth2.get_current_user)):
    user = db.get(models.User, id)

    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User with id {id} not found")
    
    if user.id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not allowed to delete another user")


    db.delete(user)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
