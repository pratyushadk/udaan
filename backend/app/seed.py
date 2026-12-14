from datetime import date, datetime, timedelta, timezone

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.catalog import CENTRES, PROGRAM_GOAL, SAMPLE_SESSIONS, SUGGESTIONS
from app.models import (
    Acknowledgement,
    Centre,
    CentreAdvice,
    FocusInstruction,
    FocusSuggestion,
    Insight,
    ProgramGoal,
    SessionUpdate,
    SuggestionPolish,
    TeachingSuggestion,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def ensure_reference_data(db: Session) -> None:
    if db.query(Centre).count() == 0:
        for item in CENTRES:
            db.add(Centre(**item))
        db.commit()

    if db.query(ProgramGoal).count() == 0:
        db.add(ProgramGoal(text=PROGRAM_GOAL))
        db.commit()

    if db.query(TeachingSuggestion).count() == 0:
        for tag, texts in SUGGESTIONS.items():
            for index, text in enumerate(texts):
                db.add(TeachingSuggestion(skill_tag=tag, suggestion_text=text, sort_order=index))
        db.commit()


def _centre_map(db: Session) -> dict[str, Centre]:
    return {centre.name: centre for centre in db.query(Centre).all()}


def seed_sample_story(db: Session) -> None:
    ensure_reference_data(db)
    if db.query(SessionUpdate).count() > 0:
        return

    centres = _centre_map(db)
    today = date.today()
    for item in SAMPLE_SESSIONS:
        db.add(
            SessionUpdate(
                centre_id=centres[item["centre"]].id,
                session_date=today - timedelta(days=item["days_ago"]),
                children_present=item["present"],
                observation=item["observation"],
                skill_tag=item["tag"],
                created_at=_now() - timedelta(days=item["days_ago"]),
            )
        )
    db.commit()


def reset_demo(db: Session) -> None:
    db.execute(delete(Acknowledgement))
    db.execute(delete(CentreAdvice))
    db.execute(delete(Insight))
    db.execute(delete(FocusSuggestion))
    db.execute(delete(FocusInstruction))
    db.execute(delete(SessionUpdate))
    db.execute(delete(SuggestionPolish))
    db.commit()
    seed_sample_story(db)
