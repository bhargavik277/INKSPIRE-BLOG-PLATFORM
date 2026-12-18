# Inkspire — Full-Stack Blogging Platform

Inkspire is a full-stack editorial blogging platform built with **React + Vite + Tailwind CSS** on the frontend and **FastAPI + SQLAlchemy 2.x + PostgreSQL** on the backend. It provides users with a platform to create, manage, publish, and explore blog posts through a clean and user-friendly interface.

## Internship Information

- **Intern ID:** CIS1077
- **Full Name:** Bhargavi Keche
- **No. of Weeks:** 4 Weeks
- **Project Name:** Inkspire — Full-Stack Blogging Platform
- **Project Scope:** Design and development of a full-stack editorial blogging platform that enables users to register, log in, create, edit, delete, and publish blog posts, manage drafts, explore published articles, and interact through comments. The project includes frontend development, backend API development, PostgreSQL database integration, authentication, and cloud deployment.

## Project Deliverables

The following deliverables are included as part of the CODTECH internship project:

- **Source Code:** Complete frontend and backend source code of the Inkspire blogging platform.
- **README File:** Project overview, internship information, features, technology stack, project structure, setup instructions, environment variables, and API documentation.
- **Screenshots:** Screenshots demonstrating the application's user interface and major functionalities.
- **Output Images:** Images showing the working application and its important outputs.
- **Documentation:** Technical documentation covering the project architecture, technologies, database migrations, API endpoints, installation, configuration, and execution.

## Project Links

- **Live Application:** [Inkspire — Live Website](https://inkspire-blog-platform-cyan.vercel.app/)
- **Backend API:** [Inkspire — Render Backend](https://inkspire-blog-platform-6qi3.onrender.com/)
- **API Documentation:** [Interactive Swagger Documentation](https://inkspire-blog-platform-6qi3.onrender.com/docs)
- **GitHub Repository:** [INKSPIRE-BLOG-PLATFORM](https://github.com/bhargavik277/INKSPIRE-BLOG-PLATFORM)

## Main Features

- **User Registration & Login:** Account creation with email/username uniqueness checks and Argon2id password hashing.
- **JWT Authentication:** Signed Bearer access tokens with configurable expiry and automatic session restoration on page reload.
- **Public Blog Feed:** Lists published stories newest-first with author `@username`, excerpt, category, publication date, and estimated reading time.
- **Search, Category Filters & Pagination:** Filter published posts by title/content keyword, category, and page.
- **Create, Edit & Delete Posts:** Post editor supporting `title`, `excerpt`, `category`, `content`, and confirmation before deletion.
- **Draft & Publish Workflow:** Private drafts are hidden from public endpoints and visible only in the author's **My Posts** workspace.
- **My Posts:** Dedicated authenticated view listing both published stories and drafts with status badges and quick edit/delete actions.
- **Comments & Ownership Enforcement:** Readers can view comments on published posts, authenticated users can add comments, and authors can delete only their own posts and comments (enforced server-side).

## Technology Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Motion
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.x, Pydantic v2, Pydantic Settings, Alembic, PostgreSQL (`psycopg2-binary`), PyJWT, Argon2 (`argon2-cffi`)
- **Database:** PostgreSQL
- **Deployment:** Vercel (Frontend), Render (Backend and PostgreSQL hosting)

## Project Structure

```text
inspire-blog-platform/
├── backend/
│   ├── alembic/
│   │   ├── versions/
│   │   │   ├── db74f2e2057c_create_users_posts_and_comments_tables.py
│   │   │   └── 565e8130e68a_add_excerpt_column_to_posts.py
│   │   └── env.py
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py          # Pydantic Settings loading backend/.env
│   │   │   ├── dependencies.py    # JWT Bearer get_current_user dependency
│   │   │   └── security.py        # Argon2id hashing & PyJWT helpers
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── post.py
│   │   │   └── comment.py
│   │   ├── routes/
│   │   │   ├── auth.py
│   │   │   ├── comments.py
│   │   │   ├── health.py
│   │   │   └── posts.py
│   │   ├── schemas/
│   │   │   ├── comment.py
│   │   │   ├── post.py
│   │   │   ├── user.py
│   │   │   └── validators.py
│   │   ├── database.py            # SQLAlchemy engine, Base & get_db
│   │   └── main.py                # FastAPI entrypoint & CORS/error handlers
│   ├── tests/
│   │   ├── test_auth.py
│   │   └── test_posts_comments_pg.py
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                   # Axios instance & auth/posts/comments clients
│   │   ├── components/            # Navbar, CommentsSection, route guards
│   │   ├── context/               # AuthProvider & context instance
│   │   ├── hooks/                 # useAuth hook
│   │   ├── pages/                 # Home, PostDetail, PostEditor, MyPosts, Profile, Auth
│   │   ├── utils/                 # Storage, error parsing & post formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── screenshots/
├── .gitignore
└── README.md
```

## Prerequisites

- **Python:** 3.12+
- **Node.js:** 20+ and **npm**
- **PostgreSQL:** Local or accessible PostgreSQL instance

## PostgreSQL Database Setup

Create the PostgreSQL database (for example, using `psql` or pgAdmin 4):

```sql
CREATE DATABASE inkspire_db;
```

## Backend Setup (Fresh Clone)

Open PowerShell in the project directory and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` with your PostgreSQL credentials and a strong generated `JWT_SECRET_KEY`.

Generate a secure JWT secret using:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Apply database migrations and start the FastAPI server:

```powershell
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

- **API Base URL:** `http://localhost:8000/api/v1`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`

## Frontend Setup

Open another PowerShell terminal in the project directory and run:

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

- **Frontend Development Server:** `http://localhost:5173`

## Environment Variables

### `backend/.env` (from `backend/.env.example`)

| Variable | Description | Placeholder / Default |
|---|---|---|
| `APP_NAME` | API display name | `Inkspire API` |
| `APP_ENV` | Runtime environment | `development` |
| `API_V1_PREFIX` | API route prefix | `/api/v1` |
| `DATABASE_URL` | PostgreSQL connection URL | `postgresql+psycopg2://postgres:your_postgres_password@localhost:5432/inkspire_db` |
| `JWT_SECRET_KEY` | Signing secret for JWT tokens | `replace_with_a_strong_random_secret_key` |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime (minutes) | `60` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173` |

### `frontend/.env` (from `frontend/.env.example`)

| Variable | Description | Placeholder / Default |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for backend API requests | `http://localhost:8000/api/v1` |

**Note:** Never commit actual `.env` files, database credentials, or secret keys to GitHub. Use the provided `.env.example` files as templates.

## Database Migration Commands

Run these commands from `backend/` with `.venv` active:

```powershell
# Check current database revision
python -m alembic current

# Apply all pending migrations
python -m alembic upgrade head

# Generate a new migration after model changes
python -m alembic revision --autogenerate -m "describe_change"

# Roll back one migration
python -m alembic downgrade -1
```

## API Endpoint Reference

Base prefix: `/api/v1` (except `GET /`).

### Health & Root

- `GET /` — Root welcome message.
- `GET /api/v1/health` — Reports `status`, `application_status`, `database_configured`, `database_reachable`, and `database_status`.

### Authentication

- `POST /api/v1/auth/register` — Register a new user (`username`/`name`, `email`, `password`).
- `POST /api/v1/auth/login` — Authenticate with `email` and `password`; returns JWT `access_token`.
- `GET /api/v1/auth/me` — Return the authenticated user's profile (requires Bearer JWT).

### Blog Posts

- `GET /api/v1/posts` — List published posts publicly (`page`, `limit`, `search`, `category`).
- `GET /api/v1/posts/mine` — List the authenticated user's published and draft posts (`page`, `limit`).
- `GET /api/v1/posts/{post_id}` — Retrieve a single published post (`404` if missing or draft).
- `POST /api/v1/posts` — Create a post (`title`, `excerpt`, `content`, `category`, `status`; requires Bearer JWT).
- `PUT /api/v1/posts/{post_id}` — Update a post (author only; requires Bearer JWT).
- `DELETE /api/v1/posts/{post_id}` — Delete a post and its comments (author only; requires Bearer JWT).

### Comments

- `GET /api/v1/posts/{post_id}/comments` — List comments for a published post.
- `POST /api/v1/posts/{post_id}/comments` — Add a comment to a published post (requires Bearer JWT).
- `DELETE /api/v1/comments/{comment_id}` — Delete a comment (comment author only; requires Bearer JWT).

## Testing & Build Commands

### Backend Tests

Run from `backend/` with `.venv` active:

```powershell
# Offline authentication unit tests
python -m unittest -v tests/test_auth.py

# Live PostgreSQL posts & comments integration tests (requires configured backend/.env)
python -m unittest -v tests/test_posts_comments_pg.py
```

### Frontend Lint & Production Build

Run from `frontend/`:

```powershell
npm run lint
npm run build
```

## Deployment

Inkspire is deployed and accessible online.

- **Frontend:** [Inkspire Live Application](https://inkspire-blog-platform-cyan.vercel.app/)
- **Backend:** [Inkspire Render API](https://inkspire-blog-platform-6qi3.onrender.com/)
- **API Documentation:** [Interactive API Documentation](https://inkspire-blog-platform-6qi3.onrender.com/docs)

The React frontend is hosted on Vercel, while the FastAPI backend and PostgreSQL database are hosted using Render.

## Screenshots and Output

Screenshots and output images demonstrating the working application are included in the `screenshots/` directory.

They showcase the user interface and major application features, including:

- Home page and published blog feed
- User registration and login
- Blog post creation and editing
- My Posts and draft management
- Published blog post details
- Comments functionality

These images provide a visual demonstration of the completed application's functionality.

## Documentation

This README serves as the primary project documentation and covers:

- Internship and project information
- Project scope and deliverables
- Features and technology stack
- Project directory structure
- Installation and configuration
- Environment variables
- Database setup and migrations
- API endpoint reference
- Testing and production build commands
- Deployment links and application screenshots

