from collections.abc import Generator

from fastapi import HTTPException, status
from sqlalchemy import MetaData, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

POSTGRES_NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""

    metadata = MetaData(naming_convention=POSTGRES_NAMING_CONVENTION)


def _create_db_engine():
    if not settings.DATABASE_URL:
        return None

    database_url = settings.DATABASE_URL

    if database_url.startswith("postgres://"):
        engine_url = database_url.replace(
            "postgres://", "postgresql+psycopg2://", 1
        )
    elif database_url.startswith("postgresql://"):
        engine_url = database_url.replace(
            "postgresql://", "postgresql+psycopg2://", 1
        )
    elif database_url.startswith("postgresql+psycopg2://"):
        engine_url = database_url
    else:
        raise ValueError(
            "Invalid DATABASE_URL scheme. Inkspire requires a PostgreSQL connection URL."
        )

    try:
        return create_engine(engine_url, pool_pre_ping=True)
    except Exception:
        # Prevent database credentials from appearing in exception messages.
        raise ValueError("Invalid DATABASE_URL configuration.") from None


engine = _create_db_engine()

SessionLocal = (
    sessionmaker(autocommit=False, autoflush=False, bind=engine)
    if engine is not None
    else None
)


def is_database_configured() -> bool:
    """Return whether DATABASE_URL is configured."""
    return engine is not None


def check_database_connection() -> bool:
    """Verify PostgreSQL connectivity and that application tables exist."""
    if engine is None:
        return False

    try:
        with engine.connect() as connection:
            # Verify basic connectivity.
            connection.execute(text("SELECT 1"))
            # Verify that the required application tables exist.
            for table_name in ("users", "posts", "comments"):
                result = connection.execute(
                    text(
                        "SELECT 1 FROM information_schema.tables "
                        "WHERE table_schema = 'public' AND table_name = :name"
                    ),
                    {"name": table_name},
                ).scalar()
                if result is None:
                    return False
        return True
    except (SQLAlchemyError, OSError):
        return False


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session per request."""
    if SessionLocal is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not configured. Set DATABASE_URL in backend/.env.",
        )

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()