import json
import logging
import os
from collections import Counter
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import inspect
from sqlalchemy.orm import Session, joinedload

from app.catalog import SKILL_LABELS, SKILL_TAGS
from app.database import SessionLocal, engine, get_db
from app.insights import advise_centre, build_whatsapp, generate_centre_briefings, suggest_next_focus
from app.models import (
    Acknowledgement,
    Base,
    Centre,
    CentreAdvice,
    FocusInstruction,
    FocusSuggestion,
    Insight,
    ProgramGoal,
    SessionUpdate,
)
from app.seed import reset_demo, seed_sample_story


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _prepare_database() -> None:
    inspector = inspect(engine)
    reset_schema = False
    if inspector.has_table("insights"):
        columns = {column["name"] for column in inspector.get_columns("insights")}
        if "centre_id" not in columns:
            reset_schema = True
    if inspector.has_table("session_updates") and not inspector.has_table("program_goals"):
        reset_schema = True
    if reset_schema:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _prepare_database()
    logging.getLogger("udaan").info("Focus text field constraints: %s", FocusIn.model_fields["text"].metadata)
    db = SessionLocal()
    try:
        seed_sample_story(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Udaan Learning Workspace", lifespan=lifespan)

origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_handler(_request, exc: RequestValidationError):
    for error in exc.errors():
        if error.get("type") == "string_too_long" and "text" in error.get("loc", ()):
            return JSONResponse(
                status_code=422,
                content={"detail": "That instruction is too long to save. Shorten it, then try again."},
            )
    return JSONResponse(
        status_code=422,
        content={"detail": "Some fields need another look. Check the form and try again."},
    )


class SessionIn(BaseModel):
    centre_id: int
    date: str
    children_present: int = Field(ge=0, le=80)
    observation: str = Field(min_length=8, max_length=600)
    skill_tag: str | None = None


class FocusIn(BaseModel):
    text: str = Field(min_length=8, max_length=2000)


class AckIn(BaseModel):
    choice: Literal["use", "adapt", "skip"]


def _session_query(db: Session):
    return db.query(SessionUpdate).options(joinedload(SessionUpdate.centre))


def _session_out(session: SessionUpdate) -> dict:
    return {
        "id": session.id,
        "centre_id": session.centre_id,
        "centre_name": session.centre.name,
        "date": session.session_date.isoformat(),
        "children_present": session.children_present,
        "observation": session.observation,
        "skill_tag": session.skill_tag,
        "skill_label": SKILL_LABELS.get(session.skill_tag) if session.skill_tag else None,
        "created_at": session.created_at.isoformat(),
    }


def _focus_out(db: Session, focus: FocusInstruction | None) -> dict | None:
    if focus is None:
        return None
    acknowledgement = (
        db.query(Acknowledgement)
        .filter(Acknowledgement.focus_id == focus.id)
        .order_by(Acknowledgement.created_at.desc())
        .first()
    )
    return {
        "id": focus.id,
        "text": focus.text,
        "whatsapp_message": focus.whatsapp_message,
        "is_active": focus.is_active,
        "created_at": focus.created_at.isoformat(),
        "acknowledgement": acknowledgement.choice if acknowledgement else None,
    }


def _insight_out(db: Session, insight: Insight | None) -> dict | None:
    if insight is None:
        return None
    try:
        source_ids = json.loads(insight.source_ids_json)
    except json.JSONDecodeError:
        source_ids = []
    sources = []
    if source_ids:
        rows = (
            _session_query(db)
            .filter(SessionUpdate.id.in_(source_ids))
            .all()
        )
        by_id = {row.id: row for row in rows}
        sources = [_session_out(by_id[item]) for item in source_ids if item in by_id]
    return {
        "id": insight.id,
        "text": insight.text,
        "confidence_note": insight.confidence_note,
        "origin": insight.origin,
        "created_at": insight.created_at.isoformat(),
        "sources": sources,
    }


def _recent_sessions(db: Session, centre_id: int | None = None) -> list[SessionUpdate]:
    query = _session_query(db).order_by(SessionUpdate.session_date.desc(), SessionUpdate.id.desc())
    if centre_id is not None:
        query = query.filter(SessionUpdate.centre_id == centre_id)
    return query.limit(12).all()


def _suggestion_out(suggestion: FocusSuggestion | None) -> dict | None:
    if suggestion is None:
        return None
    return {
        "id": suggestion.id,
        "text": suggestion.text,
        "created_at": suggestion.created_at.isoformat(),
    }


def _briefing_payload(db: Session) -> dict:
    goal = db.query(ProgramGoal).order_by(ProgramGoal.id).first()
    centres = db.query(Centre).order_by(Centre.id).all()
    items = []
    for centre in centres:
        insight = (
            db.query(Insight)
            .filter(Insight.centre_id == centre.id)
            .order_by(Insight.created_at.desc(), Insight.id.desc())
            .first()
        )
        items.append(
            {
                "centre_id": centre.id,
                "centre_name": centre.name,
                "insight": _insight_out(db, insight),
            }
        )
    suggestion = db.query(FocusSuggestion).order_by(FocusSuggestion.created_at.desc(), FocusSuggestion.id.desc()).first()
    return {
        "goal": goal.text if goal else "",
        "centres": items,
        "suggested_focus": _suggestion_out(suggestion),
    }


def _store_centre_briefings(db: Session) -> list[tuple[str, str]]:
    centres = db.query(Centre).order_by(Centre.id).all()
    grouped = {}
    for centre in centres:
        notes = [session for session in _recent_sessions(db, centre.id)]
        if notes:
            grouped[centre.name] = notes
    written = generate_centre_briefings(grouped) if grouped else {}
    pairs = []
    for centre in centres:
        if centre.name not in written:
            continue
        briefing, origin = written[centre.name]
        db.add(
            Insight(
                centre_id=centre.id,
                text=briefing["text"],
                confidence_note=briefing["confidence_note"],
                source_ids_json=json.dumps(briefing["source_ids"]),
                origin=origin,
                created_at=_now(),
            )
        )
        pairs.append((centre.name, briefing["text"]))
    return pairs


def _store_focus_suggestion(db: Session, pairs: list[tuple[str, str]]) -> None:
    goal = db.query(ProgramGoal).order_by(ProgramGoal.id).first()
    text, _origin = suggest_next_focus(goal.text if goal else "", pairs)
    db.add(FocusSuggestion(text=text, created_at=_now()))


@app.api_route("/api/health", methods=["GET", "HEAD"])
def health():
    return {
        "status": "ok",
        "llm_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
    }


@app.get("/api/centres")
def centres(db: Session = Depends(get_db)):
    rows = db.query(Centre).order_by(Centre.id).all()
    return [
        {
            "id": row.id,
            "name": row.name,
            "location_note": row.location_note,
            "photo_url": row.photo_url,
            "photo_credit": row.photo_credit,
            "photo_credit_url": row.photo_credit_url,
        }
        for row in rows
    ]


@app.get("/api/skill-tags")
def skill_tags():
    return SKILL_TAGS


@app.get("/api/sessions")
def list_sessions(centre_id: int | None = None, db: Session = Depends(get_db)):
    query = _session_query(db).order_by(SessionUpdate.session_date.desc(), SessionUpdate.id.desc())
    if centre_id is not None:
        query = query.filter(SessionUpdate.centre_id == centre_id)
    return [_session_out(row) for row in query.all()]


@app.post("/api/sessions")
def create_session(body: SessionIn, db: Session = Depends(get_db)):
    centre = db.get(Centre, body.centre_id)
    if centre is None:
        raise HTTPException(status_code=400, detail="Choose a centre from the list.")
    if body.skill_tag and body.skill_tag not in SKILL_LABELS:
        raise HTTPException(status_code=400, detail="Choose a skill from the list, or leave it blank.")
    try:
        session_date = datetime.strptime(body.date, "%Y-%m-%d").date()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Enter the session date.") from exc

    row = SessionUpdate(
        centre_id=centre.id,
        session_date=session_date,
        children_present=body.children_present,
        observation=body.observation.strip(),
        skill_tag=body.skill_tag or None,
        created_at=_now(),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _session_out(row)


@app.get("/api/summary")
def summary(db: Session = Depends(get_db)):
    sessions = _session_query(db).all()
    centres = db.query(Centre).order_by(Centre.id).all()
    counts = Counter(session.skill_tag for session in sessions if session.skill_tag)
    present = [session.children_present for session in sessions]
    centre_rows = []
    for centre in centres:
        own = [session for session in sessions if session.centre_id == centre.id]
        latest = max(own, key=lambda item: (item.session_date, item.id)) if own else None
        centre_rows.append(
            {
                "id": centre.id,
                "name": centre.name,
                "location_note": centre.location_note,
                "photo_url": centre.photo_url,
                "photo_credit": centre.photo_credit,
                "photo_credit_url": centre.photo_credit_url,
                "session_count": len(own),
                "average_attendance": round(sum(item.children_present for item in own) / len(own)) if own else 0,
                "latest_attendance": latest.children_present if latest else 0,
            }
        )
    return {
        "session_count": len(sessions),
        "average_attendance": round(sum(present) / len(present)) if present else 0,
        "attendance_low": min(present) if present else 0,
        "attendance_high": max(present) if present else 0,
        "skill_counts": [
            {"id": tag, "label": SKILL_LABELS[tag], "count": counts[tag]}
            for tag, _count in counts.most_common()
            if tag in SKILL_LABELS
        ],
        "centres": centre_rows,
    }


@app.get("/api/insights/latest")
def latest_insight(db: Session = Depends(get_db)):
    return _briefing_payload(db)


@app.post("/api/insights/generate")
def create_insight(db: Session = Depends(get_db)):
    pairs = _store_centre_briefings(db)
    if not pairs:
        raise HTTPException(status_code=400, detail="Log a session before generating a briefing.")
    _store_focus_suggestion(db, pairs)
    db.commit()
    return _briefing_payload(db)


@app.post("/api/focus/suggest")
def create_focus_suggestion(db: Session = Depends(get_db)):
    centres = db.query(Centre).order_by(Centre.id).all()
    pairs = []
    for centre in centres:
        insight = (
            db.query(Insight)
            .filter(Insight.centre_id == centre.id)
            .order_by(Insight.created_at.desc(), Insight.id.desc())
            .first()
        )
        if insight:
            pairs.append((centre.name, insight.text))
    if not pairs:
        raise HTTPException(status_code=400, detail="Generate the centre briefings before asking for a suggested focus.")
    _store_focus_suggestion(db, pairs)
    db.commit()
    suggestion = db.query(FocusSuggestion).order_by(FocusSuggestion.created_at.desc(), FocusSuggestion.id.desc()).first()
    return _suggestion_out(suggestion)


@app.post("/api/focus")
def set_focus(body: FocusIn, db: Session = Depends(get_db)):
    db.query(FocusInstruction).filter(FocusInstruction.is_active.is_(True)).update({"is_active": False})
    text = body.text.strip()
    row = FocusInstruction(
        text=text,
        whatsapp_message=build_whatsapp(text),
        is_active=True,
        created_at=_now(),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _focus_out(db, row)


@app.get("/api/focus/current")
def current_focus(db: Session = Depends(get_db)):
    row = (
        db.query(FocusInstruction)
        .filter(FocusInstruction.is_active.is_(True))
        .order_by(FocusInstruction.created_at.desc())
        .first()
    )
    return _focus_out(db, row)


@app.get("/api/focus/history")
def focus_history(db: Session = Depends(get_db)):
    rows = db.query(FocusInstruction).order_by(FocusInstruction.created_at.desc()).all()
    return [_focus_out(db, row) for row in rows]


@app.get("/api/suggestions")
def suggestions(centre_id: int, db: Session = Depends(get_db)):
    centre = db.get(Centre, centre_id)
    if centre is None:
        raise HTTPException(status_code=400, detail="Choose the centre you are working at.")
    focus = (
        db.query(FocusInstruction)
        .filter(FocusInstruction.is_active.is_(True))
        .order_by(FocusInstruction.created_at.desc())
        .first()
    )
    if focus is None:
        return {"ready": False, "centre_name": centre.name, "suggestions": []}

    notes = _recent_sessions(db, centre.id)
    anchor_id = notes[0].id if notes else 0
    cached = (
        db.query(CentreAdvice)
        .filter(
            CentreAdvice.centre_id == centre.id,
            CentreAdvice.focus_id == focus.id,
            CentreAdvice.anchor_session_id == anchor_id,
        )
        .first()
    )
    if cached:
        texts = json.loads(cached.suggestions_json)
        origin = cached.origin
    else:
        goal = db.query(ProgramGoal).order_by(ProgramGoal.id).first()
        texts, origin = advise_centre(goal.text if goal else "", centre.name, focus.text, notes)
        db.add(
            CentreAdvice(
                centre_id=centre.id,
                focus_id=focus.id,
                anchor_session_id=anchor_id,
                suggestions_json=json.dumps(texts),
                origin=origin,
            )
        )
        db.commit()

    source_note = (
        "Written for this centre from the coordinator’s focus and the notes logged here. Advisory only."
        if origin == "model"
        else "From the suggestion bank for this centre, fitted to the coordinator’s focus. Advisory only."
    )
    return {
        "ready": True,
        "centre_name": centre.name,
        "suggestions": [{"text": text, "source_note": source_note} for text in texts],
    }


@app.post("/api/focus/acknowledge")
def acknowledge(body: AckIn, db: Session = Depends(get_db)):
    focus = (
        db.query(FocusInstruction)
        .filter(FocusInstruction.is_active.is_(True))
        .order_by(FocusInstruction.created_at.desc())
        .first()
    )
    if focus is None:
        raise HTTPException(status_code=400, detail="A focus has to be set before it can be acknowledged.")
    db.add(Acknowledgement(focus_id=focus.id, choice=body.choice, created_at=_now()))
    db.commit()
    return _focus_out(db, focus)


@app.post("/api/demo/reset")
def demo_reset(db: Session = Depends(get_db)):
    reset_demo(db)
    return {"status": "ok"}
