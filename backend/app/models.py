from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Centre(Base):
    __tablename__ = "centres"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    location_note: Mapped[str] = mapped_column(String(200))
    photo_url: Mapped[str] = mapped_column(String(500))
    photo_credit: Mapped[str] = mapped_column(String(200))
    photo_credit_url: Mapped[str] = mapped_column(String(500))

    sessions: Mapped[list["SessionUpdate"]] = relationship(back_populates="centre")


class SessionUpdate(Base):
    __tablename__ = "session_updates"

    id: Mapped[int] = mapped_column(primary_key=True)
    centre_id: Mapped[int] = mapped_column(ForeignKey("centres.id"))
    session_date: Mapped[date] = mapped_column(Date)
    children_present: Mapped[int] = mapped_column(Integer)
    observation: Mapped[str] = mapped_column(Text)
    skill_tag: Mapped[str | None] = mapped_column(String(40), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    centre: Mapped[Centre] = relationship(back_populates="sessions")


class ProgramGoal(Base):
    __tablename__ = "program_goals"

    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)


class FocusSuggestion(Base):
    __tablename__ = "focus_suggestions"

    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class FocusInstruction(Base):
    __tablename__ = "focus_instructions"

    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)
    whatsapp_message: Mapped[str] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Acknowledgement(Base):
    __tablename__ = "acknowledgements"

    id: Mapped[int] = mapped_column(primary_key=True)
    focus_id: Mapped[int] = mapped_column(ForeignKey("focus_instructions.id"))
    choice: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class TeachingSuggestion(Base):
    __tablename__ = "teaching_suggestions"

    id: Mapped[int] = mapped_column(primary_key=True)
    skill_tag: Mapped[str] = mapped_column(String(40), index=True)
    suggestion_text: Mapped[str] = mapped_column(Text)
    sort_order: Mapped[int] = mapped_column(Integer)


class SuggestionPolish(Base):
    __tablename__ = "suggestion_polishes"

    id: Mapped[int] = mapped_column(primary_key=True)
    skill_tag: Mapped[str] = mapped_column(String(40))
    anchor_session_id: Mapped[int] = mapped_column(Integer)
    suggestions_json: Mapped[str] = mapped_column(Text)


class CentreAdvice(Base):
    __tablename__ = "centre_advice"

    id: Mapped[int] = mapped_column(primary_key=True)
    centre_id: Mapped[int] = mapped_column(ForeignKey("centres.id"))
    focus_id: Mapped[int] = mapped_column(ForeignKey("focus_instructions.id"))
    anchor_session_id: Mapped[int] = mapped_column(Integer, default=0)
    suggestions_json: Mapped[str] = mapped_column(Text)
    origin: Mapped[str] = mapped_column(String(20))


class Insight(Base):
    __tablename__ = "insights"

    id: Mapped[int] = mapped_column(primary_key=True)
    centre_id: Mapped[int | None] = mapped_column(ForeignKey("centres.id"), nullable=True)
    text: Mapped[str] = mapped_column(Text)
    confidence_note: Mapped[str] = mapped_column(Text)
    source_ids_json: Mapped[str] = mapped_column(Text)
    origin: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
