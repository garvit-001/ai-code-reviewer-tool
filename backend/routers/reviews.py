"""
Code review persistence endpoint.

The review is generated client-side by WebLLM running in the browser.
This endpoint only stores the code and the completed review in the database.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from dependencies import get_current_user

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


@router.post("/", response_model=schemas.ReviewResponse)
def save_review(
    payload: schemas.ReviewRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Persist a WebLLM-generated code review.
    Creates a new ChatSession unless session_id is provided.
    """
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

    user_msg = models.ChatMessage(
        session_id=session.id, role="user", content=payload.code
    )
    db.add(user_msg)

    assistant_msg = models.ChatMessage(
        session_id=session.id, role="assistant", content=payload.review
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return schemas.ReviewResponse(
        session_id=session.id,
        review=payload.review,
        message_id=assistant_msg.id,
    )
