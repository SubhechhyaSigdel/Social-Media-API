from fastapi import FastAPI
from . import database
from .router import auth, user, post,vote
from fastapi.middleware.cors import CORSMiddleware

app= FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# When your FastAPI app starts, Before the first request, It will automatically create all tables

# @app.on_event("startup")
# def on_startup():
#     database.create_db_and_tables()

app.include_router(auth.router)
app.include_router(user.router)
app.include_router(post.router)
app.include_router(vote.router)

@app.get("/")
def index():
    return {
            "name": "FastAPI Social Media API",
            "status": "running",
            "message": "Backend service is live.",
            "docs": "/docs"
            }
