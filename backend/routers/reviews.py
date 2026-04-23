"""
Code review endpoint — generates the review via OpenAI then persists it.
"""
import os

from fastapi import APIRouter, Depends, HTTPException
from openai import OpenAI
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from dependencies import get_current_user

router = APIRouter(prefix="/api/reviews", tags=["reviews"])

SYSTEM_PROMPT = """You are an expert code reviewer. When given source code:

1. **Summary** — one sentence explaining what the code does.
2. **Bugs & Errors** — identify logic errors, off-by-one issues, null-pointer risks, etc.
3. **Security** — flag injection risks, hardcoded secrets, insecure defaults, etc.
4. **Performance** — note any obvious inefficiencies or missing optimizations.
5. **Readability & Best Practices** — naming, structure, idiomatic patterns for the language.
6. **Suggestions** — provide corrected snippets where helpful.

Format your response with clear markdown headings and bullet points.
Reference specific line numbers when possible. Be concise and actionable."""


def _get_openai_client() -> OpenAI:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="OpenAI API key not configured.")
    # OpenRouter keys (sk-or-v1-...) need a custom base_url
    if api_key.startswith("sk-or-"):
        return OpenAI(api_key=api_key, base_url="https://openrouter.ai/api/v1")
    return OpenAI(api_key=api_key)


@router.post("/", response_model=schemas.ReviewResponse)
def create_review(
    payload: schemas.ReviewRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Generate a code review via OpenAI and persist it.
    """
    client = _get_openai_client()
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    lang_label = f" ({payload.language})" if payload.language and payload.language != "auto" else ""
    fence = payload.language if payload.language and payload.language != "auto" else ""
    user_content = (
        f"Please review the following code{lang_label}:\n\n"
        f"```{fence}\n{payload.code}\n```"
    )

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
            max_tokens=1500,
            temperature=0.3,
        )
        review_text = response.choices[0].message.content
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"OpenAI API error: {e}")

    if payload.session_id:
        session = (
            db.query(models.ChatSession)
            .filter(
                models.ChatSession.id == payload.session_id,
                models.ChatSession.user_id == current_user.id,
            )
            .first()
        )
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        title = next(
            (line.strip() for line in payload.code.splitlines() if line.strip()),
            "Code Review",
        )[:80]
        session = models.ChatSession(
            user_id=current_user.id,
            title=title,
            language=payload.language if payload.language != "auto" else None,
        )
        db.add(session)
        db.commit()
        db.refresh(session)

    user_msg = models.ChatMessage(session_id=session.id, role="user", content=payload.code)
    db.add(user_msg)

    assistant_msg = models.ChatMessage(
        session_id=session.id, role="assistant", content=review_text
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return schemas.ReviewResponse(
        session_id=session.id,
        review=review_text,
        message_id=assistant_msg.id,
    )
