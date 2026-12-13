from sqlmodel import delete


def test_register_success(client):
    response = client.post(
        "/register", json={"email": "new@example.com", "password": "secret123"}
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "new@example.com"
    assert "password" not in body


def test_register_duplicate_email_rejected(client, register_user):
    register_user()
    response = client.post(
        "/register", json={"email": "demo@example.com", "password": "secret123"}
    )
    assert response.status_code == 400


def test_login_wrong_password(client, register_user):
    register_user()
    response = client.post(
        "/login", data={"username": "demo@example.com", "password": "wrong-pass"}
    )
    assert response.status_code == 403


def test_login_unknown_user(client):
    response = client.post(
        "/login", data={"username": "ghost@example.com", "password": "secret123"}
    )
    assert response.status_code == 403


def test_login_success_returns_bearer_token(client, register_user):
    register_user()
    response = client.post(
        "/login", data={"username": "demo@example.com", "password": "secret123"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_posts_require_authentication(client):
    assert client.get("/posts/").status_code == 401
    assert client.get("/posts/999").status_code == 401


def test_token_for_deleted_user_is_rejected(
    client, register_user, login, db_session, models_module
):
    user = register_user()
    headers = login()
    db_session.exec(delete(models_module.User).where(models_module.User.id == user["id"]))
    db_session.commit()

    response = client.get("/posts/", headers=headers)
    assert response.status_code == 401
