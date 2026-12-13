from jose import JWTError, jwt
from datetime import datetime, timedelta, timezone
from . import models,database
from .config import settings
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

OAuth2_scheme = OAuth2PasswordBearer(tokenUrl = "login")


SECRET_KEY = settings.secret_key
ALGORITHM = settings.algorithm
EXPIRATION_TIME = settings.expiration_time

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes = EXPIRATION_TIME)
    to_encode.update({"exp": expire})

    encode_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm = ALGORITHM)
    return encode_jwt

def verify_token(token, credentials_exception):
    try:
        data = jwt.decode(token,SECRET_KEY, algorithms = [ALGORITHM])
        id = data.get("user_id")

        if not id:
            raise credentials_exception
        
        user_id = models.TokenData(id=id)

    except JWTError:
        raise credentials_exception
    
    return user_id
    
def get_current_user(db:database.SessionLocal, token=Depends(OAuth2_scheme)): # type: ignore
    credentials_exception = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail = "Not authorized ", headers={"WWW-Authenticate": "Bearer"})

    verify = verify_token(token, credentials_exception)

    user = db.get(models.User,verify.id)  #jasko token ho usko data fetch garni

    if user is None:
        raise credentials_exception

    return user
