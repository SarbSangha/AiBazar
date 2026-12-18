import re
import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from ..db import db_dep
from ..repo import media_url
from ..schemas import Category, Collection, Message, Subscribe

router = APIRouter(prefix="/api", tags=["catalog"])

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@router.get("/categories", response_model=list[Category])
def list_categories(conn: sqlite3.Connection = Depends(db_dep)):
    rows = conn.execute(
        """SELECT c.slug, c.name, c.cover, COUNT(i.id) AS count
           FROM categories c LEFT JOIN images i ON i.category_slug = c.slug
           GROUP BY c.slug ORDER BY c.sort_order, c.name"""
    ).fetchall()
    return [
        {"slug": r["slug"], "name": r["name"], "cover_url": media_url(r["cover"]), "count": r["count"]}
        for r in rows
    ]


@router.get("/collections", response_model=list[Collection])
def list_collections(conn: sqlite3.Connection = Depends(db_dep)):
    rows = conn.execute(
        """SELECT c.slug, c.name, c.cover, c.featured, COUNT(ci.image_id) AS count
           FROM collections c LEFT JOIN collection_images ci ON ci.collection_slug = c.slug
           GROUP BY c.slug ORDER BY c.sort_order, c.name"""
    ).fetchall()
    return [
        {
            "slug": r["slug"],
            "name": r["name"],
            "cover_url": media_url(r["cover"]),
            "featured": bool(r["featured"]),
            "count": r["count"],
        }
        for r in rows
    ]


@router.post("/newsletter", response_model=Message)
def subscribe(body: Subscribe, conn: sqlite3.Connection = Depends(db_dep)):
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email) or len(email) > 254:
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    cur = conn.execute("INSERT OR IGNORE INTO subscribers (email) VALUES (?)", (email,))
    if cur.rowcount == 0:
        return {"ok": True, "message": "You're already subscribed."}
    return {"ok": True, "message": "Subscribed. New shoots arrive every Friday."}
