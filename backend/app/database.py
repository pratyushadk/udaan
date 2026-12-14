import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("udaan")
BASE_DIR = Path(__file__).resolve().parent.parent
_env_path = BASE_DIR / ".env"
load_dotenv(_env_path, override=True)
logger.info(
    "Env file %s exists=%s size=%s key_loaded=%s",
    _env_path,
    _env_path.exists(),
    _env_path.stat().st_size if _env_path.exists() else 0,
    bool(os.getenv("GEMINI_API_KEY", "").strip()),
)
DEFAULT_SQLITE = f"sqlite:///{(BASE_DIR / 'udaan.db').as_posix()}"


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip() or DEFAULT_SQLITE
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://") and "+psycopg" not in url:
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _engine():
    url = _database_url()
    kwargs = {"pool_pre_ping": True}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    return create_engine(url, **kwargs)


engine = _engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
