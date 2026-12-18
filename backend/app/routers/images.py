import os
import secrets
import sqlite3
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, UploadFile

from ..config import ALLOWED_TYPES, MAX_UPLOAD_BYTES, MEDIA_DIR
from ..db import db_dep
from ..imageinfo import image_size
from ..repo import IMAGE_SELECT, image_out
from ..schemas import Image, ImagePage

router = APIRouter(prefix="/api/images", tags=["images"])


def require_admin(x_admin_token: str | None = Header(default=None)) -> None:
    """If ADMIN_TOKEN is set, uploads and deletes need a matching X-Admin-Token header."""
    expected = os.getenv("ADMIN_TOKEN")
    if expected and not (x_admin_token and secrets.compare_digest(x_admin_token, expected)):
        raise HTTPException(status_code=401, detail="Admin token required")


@router.get("", response_model=ImagePage)
def list_images(
    q: str | None = Query(default=None, description="Free-text search over title, tags and category"),
    category: str | None = Query(default=None, description="Category slug"),
    collection: str | None = Query(default=None, description="Collection slug"),
    kind: Literal["photo", "vector", "illustration"] | None = None,
    codes: str | None = Query(default=None, description="Comma-separated image codes, e.g. a cart"),
    sort: Literal["newest", "oldest", "price_asc", "price_desc"] = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=60),
    conn: sqlite3.Connection = Depends(db_dep),
):
    where, params = [], []
    if category:
        where.append("i.category_slug = ?")
        params.append(category)
    if collection:
        where.append("i.id IN (SELECT image_id FROM collection_images WHERE collection_slug = ?)")
        params.append(collection)
    if kind:
        where.append("i.kind = ?")
        params.append(kind)
    if codes is not None:
        wanted = [c.strip() for c in codes.split(",") if c.strip()][:200]
        where.append(f"i.code IN ({','.join('?' * len(wanted)) or 'NULL'})")
        params += wanted
    if q:
        for term in q.split():
            like = f"%{term}%"
            where.append("(i.title LIKE ? OR i.tags LIKE ? OR c.name LIKE ? OR i.code LIKE ? OR i.description LIKE ?)")
            params += [like] * 5

    clause = f" WHERE {' AND '.join(where)}" if where else ""
    order = {
        "newest": "i.created_at DESC, i.id DESC",
        "oldest": "i.created_at ASC, i.id ASC",
        "price_asc": "i.price_inr ASC, i.id DESC",
        "price_desc": "i.price_inr DESC, i.id DESC",
    }[sort]

    total = conn.execute(
        f"SELECT COUNT(*) FROM images i JOIN categories c ON c.slug = i.category_slug{clause}", params
    ).fetchone()[0]
    rows = conn.execute(
        f"{IMAGE_SELECT}{clause} ORDER BY {order} LIMIT ? OFFSET ?",
        [*params, page_size, (page - 1) * page_size],
    ).fetchall()

    return {
        "items": [image_out(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_more": page * page_size < total,
    }


@router.get("/{code}", response_model=Image)
def get_image(code: str, conn: sqlite3.Connection = Depends(db_dep)):
    row = conn.execute(f"{IMAGE_SELECT} WHERE i.code = ?", (code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Image not found")
    return image_out(row)


def _next_code(conn: sqlite3.Connection) -> str:
    row = conn.execute("SELECT MAX(CAST(SUBSTR(code, 4) AS INTEGER)) FROM images WHERE code LIKE 'IB-%'").fetchone()
    return f"IB-{(row[0] or 2400000) + 1}"


@router.post("", response_model=Image, status_code=201, dependencies=[Depends(require_admin)])
async def upload_image(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=3, max_length=140),
    category: str = Form(..., description="Category slug"),
    description: str = Form(default=""),
    tags: str = Form(default="", description="Comma-separated"),
    kind: Literal["photo", "vector", "illustration"] = Form(default="photo"),
    price_inr: int = Form(default=999, ge=0),
    model_released: bool = Form(default=False),
    conn: sqlite3.Connection = Depends(db_dep),
):
    ext = ALLOWED_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG or WebP image")
    if not conn.execute("SELECT 1 FROM categories WHERE slug = ?", (category,)).fetchone():
        raise HTTPException(status_code=422, detail=f"Unknown category '{category}'")

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 25 MB")

    filename = f"{secrets.token_hex(16)}{ext}"
    path = MEDIA_DIR / filename
    path.write_bytes(data)
    size = image_size(path)
    if size is None:
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=415, detail="The file is not a readable image")

    clean_tags = ",".join(t.strip().lower() for t in tags.split(",") if t.strip())
    code = _next_code(conn)
    conn.execute(
        """INSERT INTO images (code, title, description, category_slug, filename, width, height,
                               kind, tags, price_inr, model_released)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (code, title.strip(), description.strip(), category, filename, size[0], size[1],
         kind, clean_tags, price_inr, int(model_released)),
    )
    return image_out(conn.execute(f"{IMAGE_SELECT} WHERE i.code = ?", (code,)).fetchone())


@router.delete("/{code}", status_code=204, dependencies=[Depends(require_admin)])
def delete_image(code: str, conn: sqlite3.Connection = Depends(db_dep)):
    row = conn.execute("SELECT filename FROM images WHERE code = ?", (code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Image not found")
    conn.execute("DELETE FROM images WHERE code = ?", (code,))
    # Seeded images can share a file; only remove it when nothing else points at it.
    if not conn.execute("SELECT 1 FROM images WHERE filename = ?", (row["filename"],)).fetchone():
        (MEDIA_DIR / row["filename"]).unlink(missing_ok=True)
