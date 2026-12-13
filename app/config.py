import os

from dotenv import load_dotenv

# Load variables from .env in the project root
load_dotenv()


class Settings:
    """Application settings read from the environment / .env file."""

    database_url: str = os.getenv("DATABASE_URL", "")
    secret_key: str = os.getenv("SECRET_KEY", "")
    algorithm: str = os.getenv("ALGORITHM", "HS256")
    expiration_time: int = int(os.getenv("EXPIRATION_TIME", "30"))
    # Comma-separated list of browser origins allowed to call the API.
    frontend_origins: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]


settings = Settings()

_missing = [
    name
    for name, value in (
        ("DATABASE_URL", settings.database_url),
        ("SECRET_KEY", settings.secret_key),
    )
    if not value
]
if _missing:
    raise RuntimeError(
        f"Missing required environment variable(s): {', '.join(_missing)}. "
        "Set them in your shell or the project .env file."
    )
del _missing
