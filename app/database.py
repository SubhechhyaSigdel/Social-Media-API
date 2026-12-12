from typing import Annotated
from fastapi import Depends, APIRouter
from sqlmodel import SQLModel, Session, create_engine

from .config import settings

router = APIRouter()

DATABASE_URL = settings.database_url

engine = create_engine(DATABASE_URL)

def getSession():
    with Session(engine) as session:
        yield session

SessionLocal = Annotated[Session, Depends(getSession)]

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

@router.on_event("startup")
def on_startup():
    create_db_and_tables()

