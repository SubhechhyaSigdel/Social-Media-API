import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, Session, create_engine
from sqlmodel.pool import StaticPool

from app import database, models
from app.main import app

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


def get_session_override():
    with Session(engine) as session:
        yield session


@pytest.fixture(autouse=True)
def fresh_db():
    SQLModel.metadata.drop_all(engine)
    SQLModel.metadata.create_all(engine)
    app.dependency_overrides[database.getSession] = get_session_override
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def register_user(client):
    def _register(email="demo@example.com", password="secret123"):
        response = client.post(
            "/register", json={"email": email, "password": password}
        )
        assert response.status_code == 201, response.text
        return response.json()

    return _register


@pytest.fixture
def login(client):
    def _login(email="demo@example.com", password="secret123"):
        response = client.post(
            "/login", data={"username": email, "password": password}
        )
        assert response.status_code == 200, response.text
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    return _login


@pytest.fixture
def auth_headers(register_user, login):
    register_user()
    return login()


@pytest.fixture
def other_headers(register_user, login):
    register_user("other@example.com", "secret123")
    return login("other@example.com", "secret123")


@pytest.fixture
def make_post(client, auth_headers):
    def _make(title="Hello Scribe", content="My first post.", published=True):
        response = client.post(
            "/posts/",
            json={"title": title, "content": content, "published": published},
            headers=auth_headers,
        )
        assert response.status_code == 201, response.text
        return response.json()

    return _make


@pytest.fixture
def db_session():
    with Session(engine) as session:
        yield session


@pytest.fixture
def models_module():
    return models
