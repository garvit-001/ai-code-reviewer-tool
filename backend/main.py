"""
FastAPI application entry point for the AI Code Reviewer.
"""
import os

from dotenv import load_dotenv
import traceback
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database import Base, engine
from routers import auth, history, reviews

load_dotenv()

# Create all database tables on startup.
# For production, replace with Alembic migrations.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Code Reviewer API",
    description="Open Router-powered code review backend",
    version="1.0.0",
)

# ── CORS ──────────────────────────────────────────────────────────────────────────
_raw_origins = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000"
)
_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    traceback.print_exc()
    return JSONResponse(status_code=500, content={"detail": str(exc), "type": type(exc).__name__})


# ── Routers ───────────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(reviews.router)
app.include_router(history.router)


@app.get("/health", tags=["ops"])
def health_check():
    """Liveness probe for deployment health checks."""
    return {"status": "ok"}
