# AI Code Reviewer

A full-stack web application that provides AI-powered code review using an LLM via OpenRouter. Users register, paste or type code into a Monaco editor, and receive structured review feedback covering bugs, security, performance, and readability — all persisted per user in a database.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | React 18, Vite, Monaco Editor, Tailwind CSS     |
| Backend   | Python 3.12, FastAPI, SQLAlchemy, SQLite        |
| Auth      | JWT (python-jose), bcrypt password hashing      |
| LLM       | WebLLM — runs Sakana AI's `TinySwallow-1.5B` (TAID-distilled SLM) in the browser via WebGPU |
| Database  | SQLite (swappable to PostgreSQL via env var)    |

---

## Project Structure

```
project-ai/
├── backend/
│   ├── main.py               # FastAPI app entry point, CORS, routers
│   ├── models.py             # SQLAlchemy ORM models (User, ChatSession, ChatMessage)
│   ├── schemas.py            # Pydantic request/response schemas
│   ├── database.py           # DB engine and session setup
│   ├── security.py           # JWT creation/decoding, bcrypt hashing
│   ├── dependencies.py       # get_current_user FastAPI dependency
│   ├── routers/
│   │   ├── auth.py           # /api/auth/register, /login, /me
│   │   ├── reviews.py        # /api/reviews/ — LLM code review
│   │   └── history.py        # /api/history/ — session listing and detail
│   ├── .env                  # Environment variables (not committed)
│   └── requirements.txt      # Python dependencies
└── frontend/
    ├── src/
    │   ├── api/              # Axios API clients (auth, reviews, history)
    │   ├── components/       # CodeEditor, ReviewPanel, HistorySidebar, etc.
    │   ├── context/          # AuthContext (JWT state, login/register/logout)
    │   ├── pages/            # AuthPage, MainPage
    │   └── App.jsx           # Router setup with protected routes
    ├── vite.config.js        # Dev proxy: /api → http://127.0.0.1:8000
    └── package.json
```

---

## Features

- **User Authentication** — Register, login, logout with JWT tokens persisted in localStorage
- **Monaco Code Editor** — Syntax highlighting, language selection, 50,000-character limit
- **In-Browser AI Review** — LLM runs entirely via WebGPU using WebLLM — no API key needed, works offline after first load
- **Streaming Output** — Review tokens stream into the panel in real time as the model generates them
- **Markdown Rendering** — Review output rendered with syntax-highlighted code blocks
- **Chat History** — All sessions saved to SQLite, browsable in the sidebar
- **Loading State** — Spinner and disabled controls while the LLM is generating
- **Keyboard Shortcut** — `Ctrl+Enter` / `Cmd+Enter` triggers a review
- **Protected Routes** — `/app` redirects to login if unauthenticated
- **Error Handling** — Inline error messages for API failures, validation errors, and rate limits

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- Chrome 113+ or Edge 113+ (WebGPU required)
- Dedicated GPU with at least 4 GB VRAM (NVIDIA or AMD) — TinySwallow-1.5B will not load on integrated graphics

---

## Setup & Running Locally

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

Copy `.env.example` to `.env` and fill in your values:

```env
OPENROUTER_API_KEY=your_key_here
LLM_MODEL=openrouter/free
SECRET_KEY=your_random_secret
DATABASE_URL=sqlite:///./code_review.db
ALLOWED_ORIGINS=http://localhost:5173
```

Start the server:

```bash
uvicorn main:app --reload --port 8000
```

API docs available at `http://127.0.0.1:8000/docs`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`

---

## Environment Variables

| Variable                    | Description                                  | Default                        |
|-----------------------------|----------------------------------------------|--------------------------------|
| `SECRET_KEY`                | JWT signing secret                           | required in production         |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime in minutes                    | `1440` (24 h)                  |
| `DATABASE_URL`              | SQLAlchemy DB URL                            | `sqlite:///./code_review.db`   |
| `ALLOWED_ORIGINS`           | Comma-separated CORS origins                 | `http://localhost:5173`        |

---

## API Endpoints

| Method | Path                      | Auth     | Description                        |
|--------|---------------------------|----------|------------------------------------|
| POST   | `/api/auth/register`      | No       | Create a new user account          |
| POST   | `/api/auth/login`         | No       | Get a JWT access token             |
| GET    | `/api/auth/me`            | Bearer   | Get current user profile           |
| POST   | `/api/reviews/`           | Bearer   | Submit code for AI review          |
| GET    | `/api/history/`           | Bearer   | List all sessions for current user |
| GET    | `/api/history/{id}`       | Bearer   | Get full session with messages     |
| GET    | `/health`                 | No       | Liveness probe                     |

---

## Database Schema

```
users
  id, username, email, hashed_password, is_active, created_at

chat_sessions
  id, user_id (FK), title, language, created_at

chat_messages
  id, session_id (FK), role (user|assistant), content, created_at
```

---

## Linting

```bash
cd frontend
npm run lint
```

---

## Switching to PostgreSQL

Update `DATABASE_URL` in `.env`:

```env
DATABASE_URL=postgresql+psycopg2://user:password@host:5432/code_review
```

Add the driver: `pip install psycopg2-binary`
