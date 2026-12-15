from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.validators import require_non_blank


class CommentCreate(BaseModel):
    """Payload for creating a comment on a blog post."""

    content: str = Field(..., min_length=1, max_length=5000)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        return require_non_blank(value, "content")


class CommentResponse(BaseModel):
    """Serialized comment returned by the API."""

    id: int
    content: str
    author_id: int
    author_username: str | None = None
    post_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
