# AI Stock Bazar

A stock-image marketplace for India: list, search, preview and add images to a cart.
The home page follows the design in `Home · Desktop-html/`.

- **frontend/**: React 19 + Vite + React Router
- **backend/**: Python FastAPI + SQLite, with image files served from `backend/media/`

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

On first start the database (`backend/imagebazar.db`) is created and seeded with 22 images,
12 categories and 14 collections. To reset it, run `python -m app.seed --reset`.

**Frontend** (http://localhost:5174)

```bash
cd frontend
npm install
npm run dev
```

Vite forwards `/api` and `/media` to the backend, so no CORS setup is needed in development.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/images` | List images. Query: `q`, `category`, `collection`, `kind`, `codes`, `sort` (`newest`, `oldest`, `price_asc`, `price_desc`), `page`, `page_size` |
| GET | `/api/images/{code}` | One image, e.g. `IB-2410387` |
| POST | `/api/images` | Upload and list an image (multipart: `file`, `title`, `category`, optional `description`, `tags`, `kind`, `price_inr`, `model_released`) |
| DELETE | `/api/images/{code}` | Remove an image |
| GET | `/api/categories` | Categories with live image counts |
| GET | `/api/collections` | Collections. `featured: true` ones appear in the home page strip |
| POST | `/api/newsletter` | `{ "email": "..." }` |

Example upload:

```bash
curl -X POST http://127.0.0.1:8000/api/images \
  -F file=@photo.jpg -F title="Holi in Mathura" -F category=festivals -F tags="holi,colours" -F price_inr=1499
```

### Protecting uploads

Uploads and deletes are open by default. Set `ADMIN_TOKEN` before starting the backend
and send the same value in an `X-Admin-Token` header to require it:

```bash
set ADMIN_TOKEN=change-me      # PowerShell: $env:ADMIN_TOKEN="change-me"
```

### Settings (environment variables)

- `DB_PATH`: SQLite file location
- `MEDIA_DIR`: where image files are stored
- `CORS_ORIGINS`: comma-separated origins allowed to call the API (only needed when the frontend is served from another origin)
- `VITE_API_BASE` (frontend build): API origin when it is not the same origin as the site

## Status

Working now:
- Home page (every section in the design)
- Search page with category, type, sort and collection filters
- Quick preview with a watermark
- Cart and lightbox, kept in the browser's localStorage
- Newsletter signup
- Upload API

Not built yet (the buttons are in place):
- Log in and sign up
- Checkout and payment
- Image detail page
- Pricing page
- License page
- Upload form in the UI (use the API or `/docs` for now)

The client logos and testimonial on the home page are placeholders from the design.
Replace them with real ones.
