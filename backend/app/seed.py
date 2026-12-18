"""Seed the database with the catalogue shown in the home design.

Run:  python -m app.seed          (adds seed data if the DB is empty)
      python -m app.seed --reset  (wipes the DB first)
"""
import sys
from datetime import datetime, timedelta, timezone

from .config import DB_PATH, MEDIA_DIR
from .db import get_conn, init_db
from .imageinfo import image_size

CATEGORIES = [
    # slug, name, cover file
    ("festivals", "Festivals", "62ec4ebe90a50e2f7dccf58faaac521d.jpg"),
    ("business", "Business", "29bc36a94e21346f7cb09180a9e31587.jpg"),
    ("families", "Families", "1b32fd7de79ecf67f6ad3043c19858a5.jpg"),
    ("food", "Food", "e90c3ded64c65ece848fd387359a54e3.jpg"),
    ("travel", "Travel", "c373a61fec8e8a9148995eaafadc42a5.jpg"),
    ("healthcare", "Healthcare", "1b81d485d11aaa3e4515d1e660181875.jpg"),
    ("weddings", "Weddings", "57ba240d70778dfbff9db0ce39aab550.jpg"),
    ("real-estate", "Real estate", "c364ee9c681748c922148d8551ebb84e.jpg"),
    ("education", "Education", "4c53eb8847b5ff9202cf763dfeacaa1e.jpg"),
    ("cities", "Cities", "c44f0df2a353583a40c80180cabce3a8.jpg"),
    ("agriculture", "Agriculture", "b1338f13ad168876abec5ece38bfe0f8.jpg"),
    ("lifestyle", "Lifestyle", "b1334f2474f3d3f65e1613c01c85eceb.jpg"),
]

# Newest first. (code, title, category, file, price, model_released, tags)
IMAGES = [
    ("IB-2410387", "Family lighting diyas on Diwali", "festivals", "a2d14a2ddefd75f6634afecfe4b01729.jpg", 2499, 1, "diwali,diya,family,festival,lights"),
    ("IB-2410122", "Sunlit living room, new apartment", "real-estate", "c364ee9c681748c922148d8551ebb84e.jpg", 1499, 0, "interior,home,apartment,living room"),
    ("IB-2409954", "Morning chai at a roadside stall", "lifestyle", "a7c59251a7bb81ffcc1f84fa653ad8a4.jpg", 999, 1, "chai,tea,street,morning"),
    ("IB-2409871", "Team review in a Bengaluru office", "business", "29bc36a94e21346f7cb09180a9e31587.jpg", 1999, 1, "office,team,meeting,bengaluru,work"),
    ("IB-2409860", "Houseboat on the Kerala backwaters", "travel", "16d54c8a60dd02c3cc17357409c22a23.jpg", 1499, 0, "kerala,houseboat,backwaters,monsoon"),
    ("IB-2409813", "Mother and daughter cooking at home", "families", "1b32fd7de79ecf67f6ad3043c19858a5.jpg", 1999, 1, "family,cooking,kitchen,home"),
    ("IB-2409777", "North Indian thali, top view", "food", "e90c3ded64c65ece848fd387359a54e3.jpg", 999, 0, "thali,food,regional kitchens,top view"),
    ("IB-2409702", "Young founders planning a launch", "business", "6d771e495bfee4a06a37fdfac8acf205.jpg", 1999, 1, "startup,founders,work from home,planning"),
    ("IB-2409688", "Mumbai skyline at dusk", "cities", "c44f0df2a353583a40c80180cabce3a8.jpg", 1499, 0, "mumbai,skyline,city,dusk"),
    ("IB-2409640", "Sunrise yoga on a rooftop terrace", "healthcare", "3551213b99ac35a66b42926bbc57deb5.jpg", 1499, 1, "yoga,wellness,sunrise,health"),
    ("IB-2409599", "Couple walking on a Goa beach", "travel", "fda57a19eb69b2fc2e03d2124163a6c2.jpg", 1499, 1, "goa,beach,couple,travel"),
    ("IB-2409541", "Doctor consulting an elderly patient", "healthcare", "1b81d485d11aaa3e4515d1e660181875.jpg", 1999, 1, "doctor,senior citizens,clinic,healthcare"),
    ("IB-2409488", "Friends playing Holi with coloured powder", "festivals", "e6ec1db368c7dc4b4a5eff8b800e5305.jpg", 1999, 1, "holi,colours,friends,festival"),
    ("IB-2409431", "Crowd watching Diwali fireworks", "festivals", "62ec4ebe90a50e2f7dccf58faaac521d.jpg", 1499, 0, "diwali,fireworks,crowd,night"),
    ("IB-2409377", "Trekkers in the Himalayan foothills", "travel", "c373a61fec8e8a9148995eaafadc42a5.jpg", 1499, 0, "himalaya,trek,mountains,adventure"),
    ("IB-2409320", "Marigold garlands for a wedding", "weddings", "57ba240d70778dfbff9db0ce39aab550.jpg", 999, 0, "indian wedding,marigold,decor,garland"),
    ("IB-2409266", "Students in a classroom", "education", "4c53eb8847b5ff9202cf763dfeacaa1e.jpg", 1499, 1, "school,classroom,students,blackboard"),
    ("IB-2409213", "Farmer standing in a mustard field", "agriculture", "b1338f13ad168876abec5ece38bfe0f8.jpg", 1499, 1, "farmer,mustard,field,rural"),
    ("IB-2409170", "Festive fabric drapes in bright colours", "lifestyle", "b1334f2474f3d3f65e1613c01c85eceb.jpg", 999, 0, "fabric,textile,colour,pattern"),
    ("IB-2409122", "Commuters in a metro station", "cities", "bc1c08710adfd185dd43c08cf7a58780.jpg", 1499, 1, "metro,commute,tier-2 city,station"),
    ("IB-2409078", "Family reading together at home", "families", "af1d20cd274fd149eec18d2ea505fd06.jpg", 1999, 1, "family,reading,home,evening"),
    ("IB-2409031", "Camel caravan in the Thar desert", "travel", "c93d41199fecb54f24da49150f48b63a.jpg", 1499, 0, "rajasthan,thar,desert,camel"),
]

# slug, name, cover, featured (shown in the top strip), sort, image selector
COLLECTIONS = [
    ("festive-season-2026", "Festive season 2026", "a2d14a2ddefd75f6634afecfe4b01729.jpg", 1, 1, {"categories": ["festivals", "weddings"]}),
    ("modern-indian-workplace", "Modern Indian workplace", "29bc36a94e21346f7cb09180a9e31587.jpg", 1, 2, {"categories": ["business"]}),
    ("homes-and-interiors", "Homes and interiors", "c364ee9c681748c922148d8551ebb84e.jpg", 1, 3, {"categories": ["real-estate"], "codes": ["IB-2409078"]}),
    ("tier-2-city-life", "Tier-2 city life", "bc1c08710adfd185dd43c08cf7a58780.jpg", 1, 4, {"categories": ["cities"], "codes": ["IB-2409954"]}),
    ("monsoon-moods", "Monsoon moods", "16d54c8a60dd02c3cc17357409c22a23.jpg", 1, 5, {"codes": ["IB-2409860", "IB-2409954"]}),
    ("wellness-at-home", "Wellness at home", "3551213b99ac35a66b42926bbc57deb5.jpg", 1, 6, {"categories": ["healthcare"]}),
    ("regional-kitchens", "Regional kitchens", "e90c3ded64c65ece848fd387359a54e3.jpg", 1, 7, {"categories": ["food"], "codes": ["IB-2409813"]}),
    ("festivals-of-india", "Festivals of India", "a2d14a2ddefd75f6634afecfe4b01729.jpg", 0, 10, {"categories": ["festivals"]}),
    ("business-and-workplace", "Business and workplace", "6d771e495bfee4a06a37fdfac8acf205.jpg", 0, 11, {"categories": ["business"]}),
    ("families-at-home", "Families at home", "af1d20cd274fd149eec18d2ea505fd06.jpg", 0, 12, {"categories": ["families"]}),
    ("food-and-kitchens", "Food and kitchens", "e90c3ded64c65ece848fd387359a54e3.jpg", 0, 13, {"categories": ["food"], "codes": ["IB-2409813"]}),
    ("everyday-lifestyle", "Everyday lifestyle", "a7c59251a7bb81ffcc1f84fa653ad8a4.jpg", 0, 14, {"categories": ["lifestyle", "families"]}),
    ("real-estate", "Real estate", "c364ee9c681748c922148d8551ebb84e.jpg", 0, 15, {"categories": ["real-estate"]}),
    ("travel-across-india", "Travel across India", "c93d41199fecb54f24da49150f48b63a.jpg", 0, 16, {"categories": ["travel"]}),
]


def seed(reset: bool = False) -> None:
    if reset and DB_PATH.exists():
        DB_PATH.unlink()
    init_db()
    with get_conn() as conn:
        if conn.execute("SELECT COUNT(*) FROM images").fetchone()[0]:
            print("Database already has images; skipping seed (use --reset to start over).")
            return

        conn.executemany(
            "INSERT INTO categories (slug, name, cover, sort_order) VALUES (?, ?, ?, ?)",
            [(s, n, c, i) for i, (s, n, c) in enumerate(CATEGORIES)],
        )

        now = datetime.now(timezone.utc).replace(microsecond=0)
        for i, (code, title, cat, fname, price, released, tags) in enumerate(IMAGES):
            size = image_size(MEDIA_DIR / fname) or (None, None)
            created = (now - timedelta(hours=6 * i)).strftime("%Y-%m-%d %H:%M:%S")
            conn.execute(
                """INSERT INTO images (code, title, category_slug, filename, width, height, tags,
                                       price_inr, model_released, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (code, title, cat, fname, size[0], size[1], tags, price, released, created),
            )

        for slug, name, cover, featured, order, sel in COLLECTIONS:
            conn.execute(
                "INSERT INTO collections (slug, name, cover, featured, sort_order) VALUES (?, ?, ?, ?, ?)",
                (slug, name, cover, featured, order),
            )
            cats = sel.get("categories", [])
            codes = sel.get("codes", [])
            conn.execute(
                f"""INSERT OR IGNORE INTO collection_images (collection_slug, image_id)
                    SELECT ?, id FROM images
                    WHERE category_slug IN ({",".join("?" * len(cats)) or "''"})
                       OR code IN ({",".join("?" * len(codes)) or "''"})""",
                (slug, *cats, *codes),
            )

    print(f"Seeded {len(IMAGES)} images, {len(CATEGORIES)} categories, {len(COLLECTIONS)} collections.")


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
