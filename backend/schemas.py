"""
Pydantic schemas for request/response validation and serialization.
"""
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr, field_validator


# ── Auth ─────────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str

    @field_validator("username")
    @classmethod
    def username_valid(cls, v: str) -> str:
        v = v.strip()
        if not v.replace("_", "").isalnum():
            raise ValueError("Username must be alphanumeric (underscores allowed)")
        if len(v) < 3 or len(v) > 30:
            raise ValueError("Username must be 3–30 characters")
        return v

    @field_validator("password")
    @classmethod
    def password_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Reviews ───────────────────────────────────────────────────────────────────────

class ReviewRequest(BaseModel):
    code: str
    language: str = "auto"
    review: str                        # generated client-side by WebLLM
    session_id: Optional[int] = None  # append to existing session when provided

    @field_validator("code")
    @classmethod
    def code_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Code cannot be empty")
        if len(v) > 50_000:
            raise ValueError("Code too long — maximum 50,000 characters")
        return v


class ReviewResponse(BaseModel):
    session_id: int
    review: str
    message_id: int


# ── History ───────────────────────────────────────────────────────────────────────

class MessageItem(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionSummary(BaseModel):
    id: int
    title: str
    language: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionDetail(BaseModel):
    id: int
    title: str
    language: Optional[str]
    created_at: datetime
    messages: List[MessageItem] = []

    model_config = {"from_attributes": True}
