def require_non_blank(value: str, field_name: str) -> str:
    """Strip surrounding whitespace and reject empty or whitespace-only text."""
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} must not be empty or whitespace only.")
    return stripped


def normalize_optional_text(value: str | None) -> str | None:
    """Strip optional text and convert blank strings to None."""
    if value is None:
        return None
    stripped = value.strip()
    return stripped if stripped else None
