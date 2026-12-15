from fastapi import APIRouter

from app.core.config import settings
from app.database import check_database_connection, is_database_configured

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check() -> dict[str, object]:
    """Return application availability and database readiness without credentials."""
    configured = is_database_configured()
    reachable = check_database_connection() if configured else False
    database_status = (
        "ready" if reachable else ("unreachable" if configured else "not_configured")
    )
    return {
        "status": "ok" if reachable else "degraded",
        "application_status": "ok",
        "app": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database_configured": configured,
        "database_reachable": reachable,
        "database_status": database_status,
    }
