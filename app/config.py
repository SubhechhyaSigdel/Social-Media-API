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


settings = Settings()
