from typing import Annotated
from fastapi import Depends
from sqlmodel import SQLModel, Session, create_engine

from .config import settings

DATABASE_URL = settings.database_url

engine = create_engine(DATABASE_URL)

def getSession():
    with Session(engine) as session:
        yield session

SessionLocal = Annotated[Session, Depends(getSession)]

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

