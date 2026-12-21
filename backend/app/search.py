"""Full-text search over images.search_text.

SQLite uses an FTS5 index, Postgres a GIN-indexed tsvector column (see the first migration).
Every word the user types must match; each word also matches as a prefix,
so "fam" finds "family" and "wedd" finds "wedding".
"""
import re

from sqlalchemy import ColumnElement, Select, func, literal_column, select, text

from .config import IS_SQLITE
from .models import Image

# Word characters plus the combining marks of Indian scripts (Devanagari to Malayalam).
_WORD = re.compile(r"[\w\u0900-\u0DFF]+")
MAX_TERMS = 8


def terms(q: str | None) -> list[str]:
    return _WORD.findall((q or "").lower())[:MAX_TERMS]


def apply(stmt: Select, words: list[str]) -> tuple[Select, ColumnElement]:
    """Restrict `stmt` to images matching every word; returns it with a relevance sort (best first)."""
    if IS_SQLITE:
        query = " ".join(f'"{w}"*' for w in words)  # words are [\w]+ only, so quoting is safe
        # One pass over the FTS index gives both the matches and their bm25 score (lower is better).
        fts = (
            select(literal_column("rowid").label("id"), literal_column("bm25(images_fts)").label("score"))
            .select_from(text("images_fts"))
            .where(text("images_fts MATCH :fts").bindparams(fts=query))
            .subquery("fts")
        )
        return stmt.join(fts, fts.c.id == Image.id), fts.c.score.asc()
    tsq = func.to_tsquery("simple", " & ".join(f"{w}:*" for w in words))
    vector = literal_column("images.search_vector")
    return stmt.where(vector.op("@@")(tsq)), func.ts_rank(vector, tsq).desc()


def build_search_text(image: Image) -> str:
    parts = [image.code, image.title, image.description, image.kind]
    if image.category is not None:
        parts.append(image.category.name)
    parts += [t.name for t in image.tags]
    return " ".join(p for p in parts if p)
