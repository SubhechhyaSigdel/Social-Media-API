from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from . import database
from .route import auth, user, post

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(database.router)
# app.include_router(user.router)
app.include_router(post.router)
app.include_router(auth.router)
