# Scribe — posts app (FastAPI + React)

A polished frontend for the Day5 FastAPI posts API.

## Stack

- **Backend** — FastAPI, SQLModel, PostgreSQL, JWT auth (`app/`)
- **Frontend** — React 18 + Vite (`frontend/`)

## Run it

Terminal 1 — API (port 8000):

```bash
cd Day5
./venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

Terminal 2 — frontend (port 5173):

```bash
cd Day5/frontend
npm install     # first time only
npm run dev
```

Open <http://localhost:5173>. API docs live at <http://localhost:8000/docs>.

## API

| Method | Path             | Auth | Notes                          |
| ------ | ---------------- | ---- | ------------------------------ |
| POST   | `/register`      | —    | `{email, password}` → user     |
| POST   | `/login`         | —    | form `username`/`password` → JWT |
| GET    | `/posts/`        | ✔    | `?limit(1–100)&skip&search`, newest first |
| GET    | `/posts/{id}`    | ✔    |                                |
| POST   | `/posts/`        | ✔    | `{title, content, published}`  |
| PUT    | `/posts/{id}`    | ✔    | owner only                     |
| DELETE | `/posts/{id}`    | ✔    | owner only                     |

## Features

- Sign in / create account with validation and inline errors
- Minimal centered feed (850px) with debounced live search, loading skeletons, empty states
- Create, edit, and delete posts (delete needs a second click to confirm)
- Drafts are private to their author; like/bookmark/comment/share actions
- Toast notifications, auto-logout on expired token (30 min)
- Responsive layout, focus-trapped dialogs (Esc closes), reduced-motion support

## Tests & lint

```bash
./venv/bin/python -m pytest tests -q   # backend API tests (in-memory SQLite)
cd frontend && npm run lint            # ESLint
```
