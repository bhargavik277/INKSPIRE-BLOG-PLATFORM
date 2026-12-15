from datetime import datetime

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.validators import normalize_optional_text, require_non_blank


class UserCreate(BaseModel):
    """Payload for registering a new user account."""

    username: str = Field(
        ...,
        min_length=3,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_.-]+$",
        validation_alias=AliasChoices("username", "name"),
    )
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    bio: str | None = Field(default=None, max_length=1000)

    @field_validator("email", mode="after")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("password must not be empty or whitespace only.")
        return value

    @field_validator("bio", mode="before")
    @classmethod
    def clean_bio(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)


class UserLogin(BaseModel):
    """Payload for authenticating an existing user with email and password."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email", mode="after")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("password must not be empty or whitespace only.")
        return value


class TokenResponse(BaseModel):
    """JWT access token response payload."""

    access_token: str
    token_type: str = "bearer"


class UserProfileUpdate(BaseModel):
    """Payload for updating a user's public profile fields."""

    username: str | None = Field(
        default=None, min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$"
    )
    bio: str | None = Field(default=None, max_length=1000)

    @field_validator("username")
    @classmethod
    def clean_username(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return require_non_blank(value, "username")

    @field_validator("bio", mode="before")
    @classmethod
    def clean_bio(cls, value: str | None) -> str | None:
        return normalize_optional_text(value)


class UserResponse(BaseModel):
    """Public user representation; excludes password hashes."""

    id: int
    username: str
    email: EmailStr
    bio: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
