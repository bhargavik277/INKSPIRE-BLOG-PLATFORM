from datetime import datetime, timedelta, timezone
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import ValidationError

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.routes.auth import login_user, read_current_user, register_user
from app.schemas.user import TokenResponse, UserCreate, UserLogin, UserResponse


class FakeSession:
    """Lightweight in-memory session double for offline unit testing (no SQLite)."""

    def __init__(self) -> None:
        self.users: list[User] = []
        self._next_id = 1

    def scalar(self, statement):
        clause = statement.whereclause
        column_name = clause.left.name
        target_value = clause.right.value
        for user in self.users:
            if getattr(user, column_name) == target_value:
                return user
        return None

    def add(self, obj: User) -> None:
        self._pending = obj

    def commit(self) -> None:
        obj = self._pending
        if obj.id is None:
            obj.id = self._next_id
            self._next_id += 1
        if obj.created_at is None:
            obj.created_at = datetime.now(timezone.utc)
        self.users.append(obj)

    def rollback(self) -> None:
        self._pending = None

    def refresh(self, obj: User) -> None:
        pass


class AuthSecurityAndRoutesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = FakeSession()
        self.secret_patch = patch.object(
            settings, "JWT_SECRET_KEY", "test-only-ephemeral-signing-key-32bytes"
        )
        self.secret_patch.start()

    def tearDown(self) -> None:
        self.secret_patch.stop()

    def test_argon2_password_hashing_and_verification(self) -> None:
        raw = "SecurePass123!"
        hashed = hash_password(raw)
        self.assertNotEqual(hashed, raw)
        self.assertTrue(hashed.startswith("$argon2id$"))
        self.assertTrue(verify_password(raw, hashed))
        self.assertFalse(verify_password("WrongPass123!", hashed))
        self.assertFalse(verify_password(raw, "not-a-valid-argon2-hash"))

    def test_successful_registration_and_safe_response(self) -> None:
        payload = UserCreate.model_validate(
            {
                "name": "alice_dev",
                "email": "Alice@Example.com",
                "password": "StrongPassword123!",
                "bio": "Backend intern",
            }
        )
        created_user = register_user(payload, db=self.db)

        self.assertEqual(created_user.id, 1)
        self.assertEqual(created_user.username, "alice_dev")
        self.assertEqual(created_user.email, "alice@example.com")
        self.assertTrue(created_user.hashed_password.startswith("$argon2id$"))
        self.assertNotEqual(created_user.hashed_password, "StrongPassword123!")

        response_data = UserResponse.model_validate(created_user).model_dump()
        self.assertNotIn("hashed_password", response_data)
        self.assertNotIn("password", response_data)
        self.assertEqual(
            set(response_data.keys()), {"id", "username", "email", "bio", "created_at"}
        )

    def test_duplicate_email_rejection(self) -> None:
        first = UserCreate(
            username="alice_one",
            email="alice@example.com",
            password="StrongPassword123!",
        )
        register_user(first, db=self.db)

        duplicate = UserCreate(
            username="alice_two",
            email="ALICE@example.com",
            password="AnotherPassword123!",
        )
        with self.assertRaises(HTTPException) as ctx:
            register_user(duplicate, db=self.db)
        self.assertEqual(ctx.exception.status_code, 409)
        self.assertEqual(ctx.exception.detail, "An account with this email already exists.")

    def test_registration_validation_errors(self) -> None:
        with self.assertRaises(ValidationError):
            UserCreate(username="alice", email="invalid-email", password="StrongPassword123!")
        with self.assertRaises(ValidationError):
            UserCreate(username="alice", email="alice@example.com", password="short")

    def test_successful_login_and_incorrect_password_rejection(self) -> None:
        register_user(
            UserCreate(
                username="bob_dev",
                email="bob@example.com",
                password="BobPassword123!",
            ),
            db=self.db,
        )

        token_resp = login_user(
            UserLogin(email="BOB@example.com", password="BobPassword123!"),
            db=self.db,
        )
        self.assertIsInstance(token_resp, TokenResponse)
        self.assertEqual(token_resp.token_type, "bearer")
        decoded = decode_access_token(token_resp.access_token)
        self.assertEqual(decoded["sub"], "1")

        with self.assertRaises(HTTPException) as bad_pw_ctx:
            login_user(
                UserLogin(email="bob@example.com", password="WrongPassword!"),
                db=self.db,
            )
        self.assertEqual(bad_pw_ctx.exception.status_code, 401)
        self.assertEqual(bad_pw_ctx.exception.detail, "Invalid email or password.")

        with self.assertRaises(HTTPException) as missing_user_ctx:
            login_user(
                UserLogin(email="nobody@example.com", password="AnyPassword123!"),
                db=self.db,
            )
        self.assertEqual(missing_user_ctx.exception.status_code, 401)
        self.assertEqual(missing_user_ctx.exception.detail, "Invalid email or password.")

    def test_authenticated_me_and_token_error_cases(self) -> None:
        register_user(
            UserCreate(
                username="carol_dev",
                email="carol@example.com",
                password="CarolPassword123!",
            ),
            db=self.db,
        )
        token_resp = login_user(
            UserLogin(email="carol@example.com", password="CarolPassword123!"),
            db=self.db,
        )

        creds = HTTPAuthorizationCredentials(
            scheme="Bearer", credentials=token_resp.access_token
        )
        current_user = get_current_user(credentials=creds, db=self.db)
        me_user = read_current_user(current_user=current_user)
        me_dict = UserResponse.model_validate(me_user).model_dump()
        self.assertEqual(me_dict["username"], "carol_dev")
        self.assertEqual(me_dict["email"], "carol@example.com")
        self.assertNotIn("hashed_password", me_dict)
        self.assertNotIn("password", me_dict)

        # Missing token
        with self.assertRaises(HTTPException) as missing_ctx:
            get_current_user(credentials=None, db=self.db)
        self.assertEqual(missing_ctx.exception.status_code, 401)

        # Invalid/tampered token
        bad_creds = HTTPAuthorizationCredentials(
            scheme="Bearer", credentials="invalid.jwt.token"
        )
        with self.assertRaises(HTTPException) as invalid_ctx:
            get_current_user(credentials=bad_creds, db=self.db)
        self.assertEqual(invalid_ctx.exception.status_code, 401)

        # Expired token
        expired_token = create_access_token(
            subject=1, expires_delta=timedelta(minutes=-5)
        )
        expired_creds = HTTPAuthorizationCredentials(
            scheme="Bearer", credentials=expired_token
        )
        with self.assertRaises(HTTPException) as expired_ctx:
            get_current_user(credentials=expired_creds, db=self.db)
        self.assertEqual(expired_ctx.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()
