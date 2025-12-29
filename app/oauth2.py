from jose import JWTError, jwt
from fastapi.security import OAuth2PasswordBearer
from datetime import datetime, timedelta
from . import models,database
from fastapi import Depends, status, HTTPException
from .config import settings

# building a JWT-based authentication system in FastAPI

# Tells FastAPI:
# “Expect the user to send a Bearer token from the /login endpoint.”
scheme = OAuth2PasswordBearer(tokenUrl="login")

SECRET_KEY = settings.secret_key
ALGORITHM = settings.algorithm
EXPIRATION_TIME = settings.expiration_time

# This function creates a valid JWT token that proves the user is logged in.

# You pass user data (like user_id) and it returns a signed JWT token.
def create_token(payload : dict):
    # Copy the payload
    to_encode = payload.copy()

    # Generate expiry time, Token becomes invalid after 32 minutes.
    expire = datetime.utcnow() + timedelta(minutes=EXPIRATION_TIME)

    # Add "exp" field, All JWTs need an expiration field.
    to_encode.update({"exp": expire})

    # Sign the token, This produces a secure encrypted token that nobody can modify.
    encode_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    return encode_jwt


# This function makes sure the token is real, safe, and not expired.
def verify_access_token(token:str, credentials_exception):
    try:

        # Try decoding the token, If :token is expired, modified, invalid, it will throw JWTError.

        payload=jwt.decode(token,SECRET_KEY,algorithms=[ALGORITHM])

        # Extract user id
        id : int = payload.get("user_id")

        # Validate user id inside token
        if id is None: 
            raise credentials_exception
        
        # Wrap inside TokenData model
        token_data = models.TokenData(id=id)

        # Catch errors
    except JWTError:
        raise credentials_exception
    
    return token_data


def get_current_user(db: database.SessionLocal, token:str= Depends(scheme)):

    # Prepare an exception
    credentials_exception = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail = "Couldnot validate credentials", headers={"WWW-Authenticate":"Bearer"})

# Verify the token
    payload = verify_access_token(token, credentials_exception)

    # Get the user from database
    user = db.get(models.User, payload.id)

    
# Return the current user
    return user