from fastapi import Depends
from sqlmodel import SQLModel, create_engine, Session
from typing import Annotated
from .config import Settings

# router = APIRouter()

# PostgreSQL URLs look like:
# postgresql://user:password@host:port/dbname

# DATABASE_URL = "postgresql://postgres:imsuvey109@localhost/fastapi"
settings = Settings()

DATABASE_URL = f"postgresql://{settings.database_username}:{settings.database_password}@{settings.database_hostname}:{settings.database_port}/{settings.database_name}"

metadata = SQLModel.metadata

# Connects to the database.
engine = create_engine(DATABASE_URL)

# Creates a database session for each request
# Automatically closes it after request
def get_session():
    with Session(engine) as session:
        yield session


# Declaring a session dependency
# Whenever you type db: SessionLocal in your route,
# FastAPI will automatically give you a database session.

SessionLocal = Annotated[Session, Depends(get_session)]


# Create tables if they do not exist
# def create_db_and_tables():
#     SQLModel.metadata.create_all(engine)

