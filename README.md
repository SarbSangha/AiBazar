# AI Stock Bazar

A stock-image marketplace for India: list, search, preview and add images to a cart.
The home page follows the design in `Home · Desktop-html/`.

- **frontend/**: React 19 + Vite + React Router
- **backend/**: Python FastAPI + SQLAlchemy (SQLite locally, Postgres in production), Pillow image
  pipeline, local disk or S3/R2 storage

## Run locally

Use two terminals.

**Backend** (http://127.0.0.1:8000, API docs at `/docs`)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On first start the database (`backend/data/aistockbazar.db`) is created and seeded with 22 images,
12 categories and 14 collections from `backend/seed_images/`. To reset it, run `python -m app.seed --reset`.
Tests: `pip install -r requirements-dev.txt` then `python -m pytest -q`.

**Frontend** (http://localhost:5174)

```bash
cd frontend
npm install
npm run dev
```

Vite forwards `/api` and `/media` to the backend, so no CORS setup is needed in development.

## Admin: uploading images

Open **`/admin`** (also linked as "Contributors" in the footer) and enter the server's `ADMIN_TOKEN`.

- **Upload**: drop or choose any number of JPEG, PNG or WebP files. Set the batch details once
  (category, type, price, visibility, tags, model release), then adjust any image on its own.
  Title, category and price are required; titles start from the file name. New categories can be
  created from any category menu. Files upload two at a time with progress, and failures (for
  example a duplicate file) can be retried one by one. The page warns before you leave with files
  not yet uploaded.
- **Library**: search every image (drafts included), filter by visibility and category, edit
  details, publish or unpublish, and delete (asks to confirm).

For thousands of files at once, the command-line importer below is faster.

## How images are stored

Every upload is checked with Pillow (real JPEG/PNG/WebP, pixel limit against decompression bombs),
then turned into three WebP renditions:

| Rendition | Size | Used for |
|---|---|---|
| `thumb_url` | 480 px | grid cards |
| `url` | 960 px | large cards, 2x screens, covers |
| `preview_url` | 1600 px, **watermarked** | quick preview |

The original is kept in **private** storage and is never served publicly; it is only available
through `GET /api/images/{code}/download` (admin-only until checkout exists). Rendition file names
carry a version, so browsers and CDNs cache them for a year. Duplicate files are refused by content hash.

## Importing thousands of images

```bash
cd backend
python -m app.cli import D:\photos --category festivals --tags "diwali,lights"
python -m app.cli import D:\photos --category-from-folder --create-categories   # folder name = category
python -m app.cli import D:\photos --csv photos.csv --create-categories          # per-file titles, tags, prices
python -m app.cli stats
python -m app.cli reprocess        # rebuild all renditions, e.g. after changing WATERMARK_TEXT
```

The importer resizes on all CPU cores (about 16 ten-megapixel photos per second on this machine),
commits every 25 images and skips files it has already imported, so an interrupted import can just be
run again. CSV columns: `file,title,category,tags,description,kind,price_inr,model_released`
(only `file` is required; the others fall back to the command-line options).

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/images` | List and search. `status=draft` or `all` needs the admin token. Query: `q`, `category`, `collection`, `tag`, `kind`, `orientation` (`landscape`, `portrait`, `square`), `model_released`, `min_price`, `max_price`, `codes`, `sort` (`relevance`, `newest`, `oldest`, `popular`, `price_asc`, `price_desc`), `page`, `page_size` (max 100) |
| GET | `/api/images/{code}` | One image, e.g. `IB-2410387` |
| GET | `/api/images/{code}/similar` | Images sharing tags, then the same category |
| GET | `/api/categories` | Categories with live image counts |
| GET | `/api/collections` | Collections. `featured: true` ones appear in the home page strip |
| POST | `/api/newsletter` | `{ "email": "..." }` |
| GET | `/api/admin/session` | **Admin.** Checks the token; returns upload limits |
| POST | `/api/images` | **Admin.** Upload one image (multipart: `file`, `title`, `category`, optional `description`, `tags`, `kind`, `price_inr`, `model_released`, `status`) |
| POST | `/api/images/bulk` | **Admin.** Up to 50 `files` with shared `category`, `tags`, `kind`, `price_inr`; titles from file names |
| PATCH | `/api/images/{code}` | **Admin.** Edit title, description, category, tags, kind, price, `status` (`published` / `draft`) |
| DELETE | `/api/images/{code}` | **Admin.** Remove an image and its files |
| GET | `/api/images/{code}/download` | **Admin.** The original file |
| POST | `/api/categories` | **Admin.** `{ "name", "cover_code" }` |
| POST | `/api/collections` | **Admin.** `{ "name", "featured", "cover_code", "codes": [...] }` |
| POST | `/api/collections/{slug}/images` | **Admin.** `{ "add": [codes], "remove": [codes] }` |

Search is full-text (SQLite FTS5 locally, a GIN-indexed `tsvector` on Postgres), matches word
prefixes and ranks by relevance. With 50,000 images, listings take 3 to 10 ms and searches about
40 ms on SQLite.

Example upload:

```bash
curl -X POST http://127.0.0.1:8000/api/images -H "X-Admin-Token: change-me" \
  -F file=@photo.jpg -F title="Holi in Mathura" -F category=festivals -F tags="holi,colours" -F price_inr=1499
```

### Protecting admin endpoints

Admin endpoints are open when `ADMIN_TOKEN` is not set (the server logs a warning). Set it and send
the same value in an `X-Admin-Token` header:

```bash
set ADMIN_TOKEN=change-me      # PowerShell: $env:ADMIN_TOKEN="change-me"
```

### Settings (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | SQLite in `backend/data/` | Postgres URL in production (`postgres://...` is accepted) |
| `STORAGE` | `local` | `local` or `s3` (AWS S3, Cloudflare R2, Backblaze B2, ...) |
| `DATA_DIR` / `MEDIA_DIR` | `backend/data`, `backend/data/media` | Local database and files |
| `S3_ENDPOINT_URL` | | e.g. `https://<account>.r2.cloudflarestorage.com` (leave empty for AWS) |
| `S3_REGION` | `auto` | |
| `S3_PUBLIC_BUCKET` | | Renditions; put a CDN / public domain in front of it |
| `S3_PRIVATE_BUCKET` | | Originals; keep it private |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | | Storage credentials |
| `MEDIA_BASE_URL` | `/media` | Public URL of renditions, e.g. `https://img.example.com` |
| `WATERMARK_TEXT` | `AI Stock Bazar` | Text tiled across previews |
| `MAX_UPLOAD_MB` / `MAX_PIXELS` | `60` / `150000000` | Upload limits |
| `PROCESS_CONCURRENCY` | `2` | Uploads resized at once per server process |
| `SEED_ON_START` | `1` | Seed demo data into an empty database on start |
| `CORS_ORIGINS` | Vite dev server | Origins allowed to call the API from another domain |
| `VITE_API_BASE` (frontend build) | | API origin when it is not the same origin as the site |

Schema changes are Alembic migrations in `backend/migrations/`; the app applies them on start
(or run `alembic upgrade head` from `backend/`).

## Status

Working now:
- Home page (every section in the design)
- Search page with category, type, sort and collection filters
- Quick preview with a watermark
- Cart and lightbox, kept in the browser's localStorage
- Newsletter signup
- Admin page at `/admin`: upload with details, edit, publish/unpublish, delete
- Upload, bulk upload, edit and delete API; bulk importer CLI
- Full-text search with relevance ranking, similar images

Not built yet (the buttons are in place):
- Log in and sign up
- Checkout and payment
- Image detail page
- Pricing page
- License page

The client logos and testimonial on the home page are placeholders from the design.
Replace them with real ones.
