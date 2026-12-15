import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models.post import Post
from app.models.user import User
from app.schemas.post import PaginatedPostResponse, PostCreate, PostResponse, PostUpdate

router = APIRouter(prefix="/posts", tags=["Posts"])


def _paginate_posts(
    db: Session,
    base_stmt,
    page: int,
    limit: int,
) -> PaginatedPostResponse:
    """Execute a paginated Post query ordered newest-first."""
    total = db.scalar(select(func.count()).select_from(base_stmt.subquery())) or 0
    total_pages = math.ceil(total / limit) if total > 0 else 0
    items = list(
        db.scalars(
            base_stmt.options(selectinload(Post.author))
            .order_by(Post.created_at.desc(), Post.id.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        ).all()
    )
    return PaginatedPostResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


@router.get("", response_model=PaginatedPostResponse)
def list_published_posts(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    search: str | None = Query(default=None, max_length=200),
    category: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
) -> PaginatedPostResponse:
    """List published posts publicly with search, category filter, and pagination."""
    stmt = select(Post).where(Post.status == "published")

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Post.title.ilike(pattern), Post.content.ilike(pattern)))

    if category and category.strip():
        stmt = stmt.where(func.lower(Post.category) == category.strip().lower())

    return _paginate_posts(db, stmt, page=page, limit=limit)


@router.get("/mine", response_model=PaginatedPostResponse)
def list_my_posts(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedPostResponse:
    """Return all posts (drafts and published) authored by the authenticated user."""
    stmt = select(Post).where(Post.author_id == current_user.id)
    return _paginate_posts(db, stmt, page=page, limit=limit)


@router.get("/{post_id}", response_model=PostResponse)
def get_published_post(
    post_id: int,
    db: Session = Depends(get_db),
) -> Post:
    """Retrieve a single published post publicly; return 404 for missing or draft posts."""
    post = db.scalar(
        select(Post)
        .options(selectinload(Post.author))
        .where(Post.id == post_id, Post.status == "published")
    )
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found.",
        )
    return post


@router.post("", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
def create_post(
    payload: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    """Create a new blog post owned by the authenticated user."""
    post = Post(
        title=payload.title,
        excerpt=payload.excerpt,
        content=payload.content,
        category=payload.category,
        status=payload.status,
        author_id=current_user.id,
        author=current_user,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return post


@router.put("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int,
    payload: PostUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Post:
    """Update an existing blog post if the authenticated user is its author."""
    post = db.scalar(
        select(Post).options(selectinload(Post.author)).where(Post.id == post_id)
    )
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found.",
        )
    if post.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this post.",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(post, field, value)

    db.commit()
    db.refresh(post)
    return post


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a blog post and its associated comments if owned by the current user."""
    post = db.scalar(
        select(Post).options(selectinload(Post.author)).where(Post.id == post_id)
    )
    if post is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found.",
        )
    if post.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this post.",
        )

    db.delete(post)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
