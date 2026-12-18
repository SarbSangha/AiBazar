import sqlite3
from contextlib import contextmanager

from .config import DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS categories (
    slug        TEXT PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    cover       TEXT,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS collections (
    slug        TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    cover       TEXT,
    featured    INTEGER NOT NULL DEFAULT 0,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS images (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    category_slug   TEXT NOT NULL REFERENCES categories(slug),
    filename        TEXT NOT NULL,
    width           INTEGER,
    height          INTEGER,
    kind            TEXT NOT NULL DEFAULT 'photo',
    tags            TEXT NOT NULL DEFAULT '',
    price_inr       INTEGER NOT NULL DEFAULT 999,
    model_released  INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS collection_images (
    collection_slug TEXT NOT NULL REFERENCES collections(slug) ON DELETE CASCADE,
    image_id        INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
    PRIMARY KEY (collection_slug, image_id)
);

CREATE TABLE IF NOT EXISTS subscribers (
    email       TEXT PRIMARY KEY,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_images_category ON images(category_slug);
CREATE INDEX IF NOT EXISTS idx_images_created ON images(created_at DESC);
"""


def connect() -> sqlite3.Connection:
    # One connection per request; it may be opened in a worker thread and used on the
    # event loop (async endpoints), so cross-thread use is allowed. It is never shared.
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def get_conn():
    conn = connect()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def db_dep():
    """FastAPI dependency yielding a connection per request."""
    with get_conn() as conn:
        yield conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(SCHEMA)
