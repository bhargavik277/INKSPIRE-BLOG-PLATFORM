from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.validators import normalize_optional_text, require_non_blank

PostStatus = Literal["draft", "published"]


class PostCreate(BaseModel):
    """Payload for creating a blog post."""

    title: str = Field(..., min_length=1, max_length=200)
    excerpt: str | None = Field(default=None, max_length=500)
    content: str = Field(..., min_length=1)
    category: str | None = Field(default=None, max_length=100)
    status: PostStatus = "draft"

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        return require_non_blank(value, "title")

    @field_validator("excerpt", mode="before")
    @classmethod
    def clean_excerpt(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        return require_non_blank(value, "content")

    @field_validator("category", mode="before")
    @classmethod
    def clean_category(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)


class PostUpdate(BaseModel):
    """Payload for partially updating an existing blog post."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    excerpt: str | None = Field(default=None, max_length=500)
    content: str | None = Field(default=None, min_length=1)
    category: str | None = Field(default=None, max_length=100)
    status: PostStatus | None = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return require_non_blank(value, "title")

    @field_validator("excerpt", mode="before")
    @classmethod
    def clean_excerpt(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return require_non_blank(value, "content")

    @field_validator("category", mode="before")
    @classmethod
    def clean_category(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)


class PostResponse(BaseModel):
    """Serialized blog post returned by the API."""

    id: int
    title: str
    excerpt: str | None = None
    content: str
    category: str | None = None
    status: PostStatus
    author_id: int
    author_username: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedPostResponse(BaseModel):
    """Paginated list of blog posts with pagination metadata."""

    items: list[PostResponse]
    total: int
    page: int
    limit: int
    total_pages: int
