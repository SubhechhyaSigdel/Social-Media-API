import time


def test_create_post(client, auth_headers):
    response = client.post(
        "/posts/",
        json={"title": "Hello", "content": "World", "published": True},
        headers=auth_headers,
    )
    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Hello"
    assert body["content"] == "World"
    assert body["published"] is True
    assert body["owner"]["email"] == "demo@example.com"


def test_create_draft(client, auth_headers):
    response = client.post(
        "/posts/",
        json={"title": "WIP", "content": "draft body", "published": False},
        headers=auth_headers,
    )
    assert response.status_code == 201
    assert response.json()["published"] is False


def test_list_returns_newest_first(client, auth_headers, make_post):
    first = make_post(title="first")
    time.sleep(0.02)
    second = make_post(title="second")

    response = client.get("/posts/", headers=auth_headers)
    assert response.status_code == 200
    titles = [post["title"] for post in response.json()]
    assert titles == ["second", "first"]
    assert response.json()[0]["id"] == second["id"]
    assert response.json()[1]["id"] == first["id"]


def test_list_pagination(client, auth_headers, make_post):
    for index in range(3):
        make_post(title=f"post {index}")
        time.sleep(0.01)

    page_one = client.get("/posts/?limit=2&skip=0", headers=auth_headers).json()
    page_two = client.get("/posts/?limit=2&skip=2", headers=auth_headers).json()
    assert len(page_one) == 2
    assert len(page_two) == 1
    assert {p["id"] for p in page_one} & {p["id"] for p in page_two} == set()


def test_list_rejects_out_of_range_pagination(client, auth_headers):
    assert client.get("/posts/?limit=101", headers=auth_headers).status_code == 422
    assert client.get("/posts/?limit=0", headers=auth_headers).status_code == 422
    assert client.get("/posts/?skip=-1", headers=auth_headers).status_code == 422


def test_search_matches_title(client, auth_headers, make_post):
    make_post(title="writing about cats")
    make_post(title="about dogs")

    results = client.get("/posts/?search=cats", headers=auth_headers).json()
    assert [post["title"] for post in results] == ["writing about cats"]


def test_get_missing_post_returns_404(client, auth_headers):
    assert client.get("/posts/9999", headers=auth_headers).status_code == 404


def test_update_own_post(client, auth_headers, make_post):
    post = make_post()
    response = client.put(
        f"/posts/{post['id']}",
        json={"title": "Edited", "content": "New body", "published": False},
        headers=auth_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Edited"
    assert body["published"] is False


def test_update_missing_post_returns_404(client, auth_headers):
    response = client.put(
        "/posts/9999",
        json={"title": "x", "content": "y", "published": True},
        headers=auth_headers,
    )
    assert response.status_code == 404


def test_cannot_update_someone_elses_post(client, auth_headers, other_headers, make_post):
    post = make_post()
    response = client.put(
        f"/posts/{post['id']}",
        json={"title": "Hijacked", "content": "nope", "published": True},
        headers=other_headers,
    )
    assert response.status_code == 403


def test_delete_own_post(client, auth_headers, make_post):
    post = make_post()
    response = client.delete(f"/posts/{post['id']}", headers=auth_headers)
    assert response.status_code == 204
    assert client.get(f"/posts/{post['id']}", headers=auth_headers).status_code == 404


def test_delete_missing_post_returns_404(client, auth_headers):
    assert client.delete("/posts/9999", headers=auth_headers).status_code == 404


def test_cannot_delete_someone_elses_post(client, other_headers, make_post):
    post = make_post()
    response = client.delete(f"/posts/{post['id']}", headers=other_headers)
    assert response.status_code == 403
