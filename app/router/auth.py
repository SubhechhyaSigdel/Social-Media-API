from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from ..database import SessionLocal
from .. import models, utils, oauth2
from fastapi.security.oauth2 import OAuth2PasswordRequestForm

# Takes username & password from the login form
# Checks if the user exists & password matches
# Returns a JWT token so the user can access protected routes

router = APIRouter(
    tags=['Authentication']
)


# It returns data in the format of models.Token.

@router.post("/login", response_model=models.Token)

# db: SessionLocal → database session dependency
# user_data → automatically extracts username and password from the login form

def login(db:SessionLocal, user_data:OAuth2PasswordRequestForm = Depends()):

    # Query database to find a user with the given email
    # first() returns the user object or None

    user = db.exec(select(models.User).where(models.User.email == user_data.username)).first()

    if not user:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid credentials")
    
    if not utils.verify(user_data.password, user.password):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid credentials")
    
    # This creates a JWT that contains user ID inside it.
    token = oauth2.create_token({"user_id": user.id})

    return {"access_token":token,
            "token_type": "bearer"}