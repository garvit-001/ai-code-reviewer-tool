# AI Code Reviewer

A full-stack web application that provides AI-powered code review using an LLM via OpenAI or OpenRouter. Users register, paste or type code into a Monaco editor, and receive structured review feedback covering bugs, security, performance, and readability — all persisted per user in a database.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | React 18, Vite, Monaco Editor, Tailwind CSS     |
| Backend   | Python 3.11, FastAPI, SQLAlchemy, SQLite        |
| Auth      | JWT (python-jose), bcrypt password hashing      |
| LLM       | OpenAI API — or any OpenRouter-compatible model |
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
│   ├── .env.example          # Environment variable template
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
- **Server-Side AI Review** — Code is sent to the backend which calls the LLM API and returns the review
- **Markdown Rendering** — Review output rendered with syntax-highlighted code blocks
- **Chat History** — All sessions saved to SQLite, browsable in the sidebar
- **Loading State** — Spinner and disabled controls while the LLM is generating
- **Keyboard Shortcut** — `Ctrl+Enter` / `Cmd+Enter` triggers a review
- **Protected Routes** — `/app` redirects to login if unauthenticated
- **Error Handling** — Inline error messages for API failures and validation errors

---

## Prerequisites

- Python 3.11+
- Node.js 18+
- An OpenAI API key **or** an OpenRouter API key (free tier available)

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
# OpenAI key — or an OpenRouter key (sk-or-v1-...)
OPENAI_API_KEY=sk-...

# Model to use:
#   OpenAI:     gpt-4o-mini, gpt-4o
#   OpenRouter: minimax/minimax-m2.5:free, google/gemma-3-27b-it:free
OPENAI_MODEL=gpt-4o-mini

SECRET_KEY=your_random_secret
DATABASE_URL=sqlite:///./code_review.db
ALLOWED_ORIGINS=http://localhost:5173
```

> **Using OpenRouter?** The backend auto-detects `sk-or-v1-` keys and routes requests to `https://openrouter.ai/api/v1`. Browse free models at https://openrouter.ai/models.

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

| Variable                      | Description                                  | Default                        |
|-------------------------------|----------------------------------------------|--------------------------------|
| `OPENAI_API_KEY`              | OpenAI or OpenRouter API key                 | required                       |
| `OPENAI_MODEL`                | Model ID to use for reviews                  | `gpt-4o-mini`                  |
| `SECRET_KEY`                  | JWT signing secret                           | required in production         |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime in minutes                      | `1440` (24 h)                  |
| `DATABASE_URL`                | SQLAlchemy DB URL                            | `sqlite:///./code_review.db`   |
| `ALLOWED_ORIGINS`             | Comma-separated CORS origins                 | `http://localhost:5173`        |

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
