# Peoplebase — Employee Records Admin

A secure, administrator-only web application for CRUD operations on employee records:
JWT authentication, layered validation (client + server + database), search, filtering,
sorting, pagination and workforce statistics — in a polished React interface.

## Stack

| Layer    | Technology |
| -------- | ---------- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Hook Form + Zod, React Router |
| Backend  | FastAPI, SQLAlchemy 2, Pydantic v2, SQLite |
| Auth     | OAuth2 password flow, JWT bearer tokens, bcrypt password hashing |

## Quick start

### 1. Backend (http://localhost:8000)

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # set SECRET_KEY and admin credentials
python seed.py                # creates the admin + 10 demo employees
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: http://localhost:8000/docs

### 2. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:8000
npm run dev
```

Sign in with the bootstrap administrator: `admin@example.com` / `Admin@12345`
(override via `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` before first run).

## Authentication & security

- Passwords are stored as bcrypt hashes; plaintext is never persisted or logged.
- Login returns a signed JWT (`HS256`, configurable TTL) that the SPA stores and sends
  as a `Bearer` token; the API returns `401` for missing, malformed or expired tokens.
- **Every** `/api/employees` route is protected by a router-level `get_current_admin`
  dependency, so employee data is unreachable without a valid admin session.
- Expired/invalid tokens are detected by the client, which clears the session and
  redirects to the login screen.
- CORS is restricted to the configured origins; secrets come from environment variables.
- The bootstrap admin is created only when no administrator exists yet.

## Validation

Three layers, all enforcing the same rules:

| Rule | Field |
| ---- | ----- |
| 2–60 chars, letters/apostrophes/hyphens only | first & last name |
| RFC-compliant address, unique (case-insensitive) | email |
| Optional, `+1 415 555 0132` style | phone |
| Must be one of the eight known departments | department |
| `> 0` and `<= 10,000,000` | salary |
| `active` / `on_leave` / `terminated` | status |
| Not in the future, after 1970-01-01 | hire date |

Client-side (Zod) gives instant inline feedback; the API re-validates with Pydantic and
returns `422` field-level errors that are mapped back onto the form inputs; duplicate
emails return `409`. The database adds unique/not-null constraints.

## API

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST | `/api/auth/login` | Exchange admin credentials for a JWT |
| GET | `/api/auth/me` | Current administrator profile |
| GET | `/api/employees` | Paged list — `search`, `department`, `status`, `sort_by`, `sort_dir`, `page`, `page_size` |
| GET | `/api/employees/stats` | Headcount, status breakdown, average salary |
| GET | `/api/employees/{id}` | Single record |
| POST | `/api/employees` | Create (`201`) |
| PATCH | `/api/employees/{id}` | Partial update |
| DELETE | `/api/employees/{id}` | Delete (`204`) |
| GET | `/api/health` | Health probe |

## Tests & checks

```bash
cd backend && .venv/bin/pytest -q && .venv/bin/ruff check .
cd frontend && npm run build && npm run lint
```

The backend suite covers authentication failures, unauthorized access, the full CRUD
lifecycle, duplicate-email conflicts and eight validation rejection cases.
