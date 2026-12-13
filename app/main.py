from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from . import database
from .config import settings
from .route import auth, post

@asynccontextmanager
async def lifespan(app: FastAPI):
    database.create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    # Local dev by default; set FRONTEND_ORIGINS in production
    # (e.g. "https://scribe.vercel.app").
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(post.router)
app.include_router(auth.router)


@app.get("/", include_in_schema=False)
def root():
    """Send visitors to the interactive API docs."""
    return RedirectResponse("/docs")