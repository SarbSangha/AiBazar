"""API tests against a throwaway SQLite database and media folder.

Run from backend/:  python -m pytest -q
"""
import io
import os
import tempfile

import pytest

_tmp = tempfile.mkdtemp(prefix="aisb-test-")
os.environ.update(DATA_DIR=_tmp, DATABASE_URL="", STORAGE="local", ADMIN_TOKEN="secret", SEED_ON_START="1")

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image as PILImage  # noqa: E402

from app.main import app  # noqa: E402

ADMIN = {"X-Admin-Token": "secret"}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def make_jpeg(w=2400, h=1600, color=(200, 80, 40)) -> bytes:
    buf = io.BytesIO()
    PILImage.new("RGB", (w, h), color).save(buf, "JPEG", quality=90)
    return buf.getvalue()


def test_seeded_catalogue(client):
    page = client.get("/api/images", params={"page_size": 5}).json()
    assert page["total"] == 22 and len(page["items"]) == 5 and page["has_more"]
    img = page["items"][0]
    assert img["code"] == "IB-2410387"
    for key in ("url", "thumb_url", "preview_url"):
        r = client.get(img[key])
        assert r.status_code == 200 and r.headers["content-type"] == "image/webp"
        assert "immutable" in r.headers["cache-control"]
    cats = client.get("/api/categories").json()
    assert len(cats) == 12 and sum(c["count"] for c in cats) == 22 and all(c["cover_url"] for c in cats)
    cols = client.get("/api/collections").json()
    assert any(c["featured"] for c in cols)


def test_search_and_filters(client):
    hits = client.get("/api/images", params={"q": "diwali"}).json()
    assert hits["total"] == 2
    assert client.get("/api/images", params={"q": "fam"}).json()["total"] >= 2  # prefix match
    assert client.get("/api/images", params={"q": "diwali fireworks"}).json()["total"] == 1
    assert client.get("/api/images", params={"q": "IB-2409860"}).json()["items"][0]["code"] == "IB-2409860"
    assert client.get("/api/images", params={"q": "zzzz"}).json()["total"] == 0
    assert client.get("/api/images", params={"q": '"); DROP TABLE images; --'}).status_code == 200
    travel = client.get("/api/images", params={"category": "travel"}).json()
    assert travel["total"] == 4 and all(i["category_slug"] == "travel" for i in travel["items"])
    assert client.get("/api/images", params={"collection": "monsoon-moods"}).json()["total"] == 2
    assert client.get("/api/images", params={"tag": "diwali"}).json()["total"] == 2
    prices = [i["price_inr"] for i in client.get("/api/images", params={"sort": "price_asc", "page_size": 100}).json()["items"]]
    assert prices == sorted(prices)
    cart = client.get("/api/images", params={"codes": "IB-2409860,IB-2409031"}).json()
    assert cart["total"] == 2
    assert client.get("/api/images", params={"codes": ""}).json()["total"] == 0


def test_upload_edit_delete(client):
    files = {"file": ("holi.jpg", make_jpeg(), "image/jpeg")}
    form = {"title": "Holi in Mathura", "category": "festivals", "tags": "Holi, colours ,holi"}
    assert client.post("/api/images", files=files, data=form).status_code == 401

    r = client.post("/api/images", files=files, data=form, headers=ADMIN)
    assert r.status_code == 201, r.text
    img = r.json()
    assert img["code"].startswith("IB-25") and img["tags"] == ["colours", "holi"]
    assert (img["width"], img["height"], img["orientation"]) == (2400, 1600, "landscape")
    with PILImage.open(io.BytesIO(client.get(img["preview_url"]).content)) as p:
        assert max(p.size) == 1600
    with PILImage.open(io.BytesIO(client.get(img["thumb_url"]).content)) as p:
        assert max(p.size) == 480
    assert client.get("/api/images", params={"q": "mathura"}).json()["total"] == 1

    # The same file again is refused.
    dup = client.post("/api/images", files=files, data=form, headers=ADMIN)
    assert dup.status_code == 409 and img["code"] in dup.json()["detail"]

    # Not an image.
    bad = client.post("/api/images", files={"file": ("x.jpg", b"not an image", "image/jpeg")}, data=form, headers=ADMIN)
    assert bad.status_code == 415

    # Originals are private.
    assert client.get(f"/api/images/{img['code']}/download").status_code == 401
    dl = client.get(f"/api/images/{img['code']}/download", headers=ADMIN)
    assert dl.status_code == 200 and dl.content[:2] == b"\xff\xd8"

    r = client.patch(f"/api/images/{img['code']}", json={"title": "Holi in Vrindavan", "status": "draft"}, headers=ADMIN)
    assert r.status_code == 200 and r.json()["title"] == "Holi in Vrindavan"
    assert client.get("/api/images", params={"q": "vrindavan"}).json()["total"] == 0  # drafts are hidden
    assert client.get(f"/api/images/{img['code']}").status_code == 404
    client.patch(f"/api/images/{img['code']}", json={"status": "published"}, headers=ADMIN)
    assert client.get("/api/images", params={"q": "vrindavan"}).json()["total"] == 1
    assert client.get("/api/images", params={"q": "mathura"}).json()["total"] == 0

    assert client.delete(f"/api/images/{img['code']}", headers=ADMIN).status_code == 204
    assert client.get(f"/api/images/{img['code']}").status_code == 404
    assert client.get(img["thumb_url"]).status_code == 404


def test_bulk_upload_and_similar(client):
    files = [("files", (f"street_food_{i}.jpg", make_jpeg(800, 1200, (i * 40, 90, 120)), "image/jpeg")) for i in range(3)]
    r = client.post("/api/images/bulk", files=files, data={"category": "food", "tags": "street food,chaat"}, headers=ADMIN)
    assert r.status_code == 201, r.text
    body = r.json()
    assert len(body["created"]) == 3 and not body["errors"]
    assert body["created"][0]["title"].startswith("Street food")
    assert body["created"][0]["orientation"] == "portrait"
    sim = client.get(f"/api/images/{body['created'][0]['code']}/similar", params={"limit": 4}).json()  # food has 4 images; itself excluded
    assert len(sim) == 3 and {s["code"] for s in sim[:2]} <= {c["code"] for c in body["created"]}


def test_collections_admin(client):
    r = client.post("/api/collections", headers=ADMIN, json={
        "name": "Rajasthan diaries", "codes": ["IB-2409031", "IB-2409377"], "cover_code": "IB-2409031"})
    assert r.status_code == 201 and r.json()["count"] == 2 and r.json()["cover_url"]
    r = client.post("/api/collections/rajasthan-diaries/images", headers=ADMIN, json={"remove": ["IB-2409377"]})
    assert r.json()["count"] == 1


def test_newsletter(client):
    assert client.post("/api/newsletter", json={"email": "a@b.co"}).json()["message"].startswith("Subscribed")
    assert "already" in client.post("/api/newsletter", json={"email": "A@b.co"}).json()["message"]
    assert client.post("/api/newsletter", json={"email": "nope"}).status_code == 422


def test_admin_session_and_drafts(client):
    assert client.get("/api/admin/session").status_code == 401
    s = client.get("/api/admin/session", headers=ADMIN).json()
    assert s["protected"] and s["max_upload_mb"] > 0 and "image/jpeg" in s["types"]

    files = {"file": ("draft.jpg", make_jpeg(900, 600, (10, 200, 90)), "image/jpeg")}
    r = client.post("/api/images", files=files, headers=ADMIN,
                    data={"title": "Draft street scene", "category": "cities", "status": "draft"})
    code = r.json()["code"]
    assert r.json()["status"] == "draft"
    assert client.get("/api/images", params={"status": "draft"}).status_code == 401
    drafts = client.get("/api/images", params={"status": "draft"}, headers=ADMIN)
    assert drafts.headers["cache-control"] == "private, no-store"
    assert code in [i["code"] for i in drafts.json()["items"]]
    everything = client.get("/api/images", params={"status": "all", "page_size": 100}, headers=ADMIN).json()
    public = client.get("/api/images", params={"page_size": 100}).json()
    assert everything["total"] == public["total"] + drafts.json()["total"]
    client.delete(f"/api/images/{code}", headers=ADMIN)
