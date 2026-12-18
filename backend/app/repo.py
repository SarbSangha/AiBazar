"""Row → API model helpers shared by the routers."""
import sqlite3

IMAGE_SELECT = """
SELECT i.*, c.name AS category
FROM images i JOIN categories c ON c.slug = i.category_slug
"""


def media_url(filename: str | None) -> str | None:
    return f"/media/{filename}" if filename else None


def image_out(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "code": row["code"],
        "title": row["title"],
        "description": row["description"],
        "category": row["category"],
        "category_slug": row["category_slug"],
        "url": media_url(row["filename"]),
        "width": row["width"],
        "height": row["height"],
        "kind": row["kind"],
        "tags": [t for t in row["tags"].split(",") if t],
        "price_inr": row["price_inr"],
        "model_released": bool(row["model_released"]),
        "created_at": row["created_at"],
    }


def slugify(text: str) -> str:
    out = "".join(ch.lower() if ch.isalnum() else "-" for ch in text)
    while "--" in out:
        out = out.replace("--", "-")
    return out.strip("-")
