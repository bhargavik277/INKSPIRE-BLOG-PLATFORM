import json
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
import uuid

from sqlalchemy import text
import uvicorn

from app.database import engine
from app.main import app


class PostsAndCommentsPostgresIntegrationTests(unittest.TestCase):
    """Real PostgreSQL + HTTP integration tests using isolated temporary records."""

    @classmethod
    def setUpClass(cls) -> None:
        if engine is None:
            raise unittest.SkipTest("DATABASE_URL is not configured.")
        cls.port = 8011
        cls.cfg = uvicorn.Config(app, host="127.0.0.1", port=cls.port, log_level="warning")
        cls.srv = uvicorn.Server(cls.cfg)
        cls.thread = threading.Thread(target=cls.srv.run, daemon=True)
        cls.thread.start()
        for _ in range(30):
            if cls.srv.started:
                break
            time.sleep(0.2)
        if not cls.srv.started:
            raise RuntimeError("Uvicorn test server failed to start.")

        cls.created_user_ids: list[int] = []
        tag = uuid.uuid4().hex[:8]
        cls.user_a = cls._create_and_login(f"author_a_{tag}", f"author_a_{tag}@example.com", "AuthorPass123!")
        cls.user_b = cls._create_and_login(f"author_b_{tag}", f"author_b_{tag}@example.com", "AuthorPass123!")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.srv.should_exit = True
        cls.thread.join(timeout=5)
        if engine is not None and cls.created_user_ids:
            with engine.begin() as conn:
                conn.execute(
                    text("DELETE FROM users WHERE id = ANY(:ids)"),
                    {"ids": cls.created_user_ids},
                )

    @classmethod
    def _req(cls, method: str, path: str, body: dict | None = None, token: str | None = None):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(
            f"http://127.0.0.1:{cls.port}{path}",
            data=data,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                raw = resp.read().decode()
                return resp.status, (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode()
            return exc.code, (json.loads(raw) if raw else None)

    @classmethod
    def _create_and_login(cls, username: str, email: str, password: str) -> dict:
        s_reg, d_reg = cls._req(
            "POST",
            "/api/v1/auth/register",
            {"username": username, "email": email, "password": password},
        )
        assert s_reg == 201, f"Failed to register {username}: {s_reg} {d_reg}"
        cls.created_user_ids.append(d_reg["id"])
        s_log, d_log = cls._req(
            "POST",
            "/api/v1/auth/login",
            {"email": email, "password": password},
        )
        assert s_log == 200, f"Failed to login {username}: {s_log} {d_log}"
        return {"id": d_reg["id"], "username": username, "token": d_log["access_token"]}

    def test_posts_and_comments_full_postgres_lifecycle(self) -> None:
        tok_a = self.user_a["token"]
        tok_b = self.user_b["token"]

        # Unauthenticated post creation rejected
        s_unauth, _ = self._req(
            "POST",
            "/api/v1/posts",
            {"title": "Unauth", "content": "Body", "status": "published"},
        )
        self.assertEqual(s_unauth, 401)

        # Create draft and published posts for User A
        s_draft, draft = self._req(
            "POST",
            "/api/v1/posts",
            {
                "title": "Secret Draft Post",
                "excerpt": "Private draft excerpt",
                "content": "Draft content hidden from public.",
                "category": "Engineering",
                "status": "draft",
            },
            token=tok_a,
        )
        self.assertEqual(s_draft, 201)
        self.assertEqual(draft["status"], "draft")
        self.assertEqual(draft["author_id"], self.user_a["id"])

        pub_posts = []
        for idx, (title, content, cat) in enumerate(
            [
                ("Alpha FastAPI Guide", "Building APIs with Python", "Backend"),
                ("Beta React Patterns", "State management and FastAPI integration", "Frontend"),
                ("Gamma Postgres Tips", "Indexing and migrations in PostgreSQL", "Backend"),
            ],
            start=1,
        ):
            s_pub, pub = self._req(
                "POST",
                "/api/v1/posts",
                {
                    "title": title,
                    "excerpt": f"Summary {idx}",
                    "content": content,
                    "category": cat,
                    "status": "published",
                },
                token=tok_a,
            )
            self.assertEqual(s_pub, 201)
            self.assertEqual(pub["excerpt"], f"Summary {idx}")
            pub_posts.append(pub)

        # Public listing excludes drafts & returns newest first
        s_list, d_list = self._req("GET", "/api/v1/posts?page=1&limit=2")
        self.assertEqual(s_list, 200)
        self.assertEqual(len(d_list["items"]), 2)
        self.assertGreaterEqual(d_list["total"], 3)
        self.assertEqual(d_list["items"][0]["id"], pub_posts[2]["id"])
        self.assertNotIn(draft["id"], [p["id"] for p in d_list["items"]])

        # Pagination page 2
        s_p2, d_p2 = self._req("GET", "/api/v1/posts?page=2&limit=2")
        self.assertEqual(s_p2, 200)
        self.assertGreaterEqual(len(d_p2["items"]), 1)

        # Search by title & content
        s_search, d_search = self._req(
            "GET",
            f"/api/v1/posts?{urllib.parse.urlencode({'search': 'FastAPI'})}",
        )
        self.assertEqual(s_search, 200)
        search_ids = {p["id"] for p in d_search["items"]}
        self.assertIn(pub_posts[0]["id"], search_ids)  # matched title
        self.assertIn(pub_posts[1]["id"], search_ids)  # matched content
        self.assertNotIn(pub_posts[2]["id"], search_ids)

        # Category filtering (case-insensitive)
        s_cat, d_cat = self._req("GET", "/api/v1/posts?category=backend")
        self.assertEqual(s_cat, 200)
        cat_ids = {p["id"] for p in d_cat["items"]}
        self.assertIn(pub_posts[0]["id"], cat_ids)
        self.assertIn(pub_posts[2]["id"], cat_ids)
        self.assertNotIn(pub_posts[1]["id"], cat_ids)

        # Retrieve published post publicly
        s_get_pub, d_get_pub = self._req("GET", f"/api/v1/posts/{pub_posts[0]['id']}")
        self.assertEqual(s_get_pub, 200)
        self.assertEqual(d_get_pub["title"], "Alpha FastAPI Guide")

        # Draft visibility restrictions
        s_get_draft, _ = self._req("GET", f"/api/v1/posts/{draft['id']}")
        self.assertEqual(s_get_draft, 404)

        # /posts/mine includes both drafts and published posts for User A
        s_mine, d_mine = self._req("GET", "/api/v1/posts/mine?page=1&limit=10", token=tok_a)
        self.assertEqual(s_mine, 200)
        mine_ids = {p["id"] for p in d_mine["items"]}
        self.assertIn(draft["id"], mine_ids)
        self.assertEqual(d_mine["total"], 4)

        # Edit owned post (200) & reject edit by User B (403)
        s_edit_ok, d_edit_ok = self._req(
            "PUT",
            f"/api/v1/posts/{pub_posts[0]['id']}",
            {"title": "Alpha FastAPI Guide Updated", "excerpt": "Updated summary"},
            token=tok_a,
        )
        self.assertEqual(s_edit_ok, 200)
        self.assertEqual(d_edit_ok["title"], "Alpha FastAPI Guide Updated")
        self.assertEqual(d_edit_ok["excerpt"], "Updated summary")

        s_edit_forbidden, _ = self._req(
            "PUT",
            f"/api/v1/posts/{pub_posts[0]['id']}",
            {"title": "Hacked Title"},
            token=tok_b,
        )
        self.assertEqual(s_edit_forbidden, 403)

        # Comments: blocked on drafts (404), allowed on published (201)
        s_cmt_draft, _ = self._req(
            "POST",
            f"/api/v1/posts/{draft['id']}/comments",
            {"content": "Cannot comment on draft"},
            token=tok_b,
        )
        self.assertEqual(s_cmt_draft, 404)

        s_get_cmt_draft, _ = self._req("GET", f"/api/v1/posts/{draft['id']}/comments")
        self.assertEqual(s_get_cmt_draft, 404)

        # Create two comments on pub_posts[0] (one by User B, one by User A)
        s_cmt_b, cmt_b = self._req(
            "POST",
            f"/api/v1/posts/{pub_posts[0]['id']}/comments",
            {"content": "Great guide!"},
            token=tok_b,
        )
        self.assertEqual(s_cmt_b, 201)
        self.assertEqual(cmt_b["author_id"], self.user_b["id"])

        s_cmt_a, cmt_a = self._req(
            "POST",
            f"/api/v1/posts/{pub_posts[0]['id']}/comments",
            {"content": "Thanks!"},
            token=tok_a,
        )
        self.assertEqual(s_cmt_a, 201)

        s_cmts, d_cmts = self._req("GET", f"/api/v1/posts/{pub_posts[0]['id']}/comments")
        self.assertEqual(s_cmts, 200)
        self.assertEqual([c["id"] for c in d_cmts], [cmt_b["id"], cmt_a["id"]])

        # Unauthorized comment deletion (User A tries to delete User B's comment -> 403)
        s_del_cmt_forbidden, _ = self._req(
            "DELETE", f"/api/v1/comments/{cmt_b['id']}", token=tok_a
        )
        self.assertEqual(s_del_cmt_forbidden, 403)

        # Authorized comment deletion (User B deletes own comment -> 204)
        s_del_cmt_ok, _ = self._req(
            "DELETE", f"/api/v1/comments/{cmt_b['id']}", token=tok_b
        )
        self.assertEqual(s_del_cmt_ok, 204)

        # Unauthorized post deletion (User B tries to delete User A's post -> 403)
        s_del_post_forbidden, _ = self._req(
            "DELETE", f"/api/v1/posts/{pub_posts[0]['id']}", token=tok_b
        )
        self.assertEqual(s_del_post_forbidden, 403)

        # Authorized post deletion (User A deletes pub_posts[0] -> 204, cascades cmt_a)
        s_del_post_ok, _ = self._req(
            "DELETE", f"/api/v1/posts/{pub_posts[0]['id']}", token=tok_a
        )
        self.assertEqual(s_del_post_ok, 204)

        s_after_del, _ = self._req("GET", f"/api/v1/posts/{pub_posts[0]['id']}")
        self.assertEqual(s_after_del, 404)

        with engine.connect() as conn:
            remaining_cmt = conn.execute(
                text("SELECT count(*) FROM comments WHERE id = :cid"),
                {"cid": cmt_a["id"]},
            ).scalar()
            self.assertEqual(remaining_cmt, 0)


if __name__ == "__main__":
    unittest.main()
