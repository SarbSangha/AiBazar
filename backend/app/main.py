from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import CORS_ORIGINS, FRONTEND_DIST, MEDIA_DIR
from .routers import catalog, images
from .seed import seed


@asynccontextmanager
async def lifespan(_: FastAPI):
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    seed()  # creates tables; inserts demo catalogue only when the DB is empty
    yield


app = FastAPI(title="AI Stock Bazar API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(images.router)
app.include_router(catalog.router)
app.mount("/media", StaticFiles(directory=MEDIA_DIR), name="media")


@app.get("/api/health", tags=["meta"])
def health():
    return {"ok": True}


# In production the built React app (frontend/dist) is served by this same process,
# so the whole site lives at one URL. In development Vite serves it instead.
if FRONTEND_DIST.is_dir():
    _dist = FRONTEND_DIST.resolve()

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith(("api/", "media/")):
            raise HTTPException(status_code=404, detail="Not found")
        file = (_dist / path).resolve()
        if path and file.is_file() and file.is_relative_to(_dist):
            return FileResponse(file)
        return FileResponse(_dist / "index.html")  # client-side routes like /search
