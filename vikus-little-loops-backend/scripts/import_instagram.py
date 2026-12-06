"""Bring the products shown on Instagram (@vikuslittleloops) into the shop.

Runs on every deploy (from bootstrap_db), and is safe to repeat:
- The first time, it creates the categories and products below. After that it
  never re-creates them, so edits or deletions made in the admin panel stick.
- Products whose Instagram post had no price are created hidden
  (is_published=False, price 0). Set a price in Admin -> Products and publish.
- Each run, any of these products that still has no photo gets one if the file
  /ig/<slug>.jpg exists on the website (put the photo in frontend/public/ig/).

Usage:
    python -m scripts.import_instagram
"""
from decimal import Decimal
from urllib.request import Request, urlopen

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.catalog import Category, Product, ProductImage
from app.models.content import HomepageSection

MARKER_KEY = "instagram_import_v1"
IG = "https://www.instagram.com/vikuslittleloops"

CATEGORIES = [
    # name, slug, emoji, sort
    ("Winter Wear", "winter-wear", "🧣", 1),
    ("Tops", "tops", "👚", 2),
    ("Bags & Pouches", "bags-pouches", "👛", 3),
    ("Coasters", "coasters", "🍎", 4),
    ("Charms & Phone Cases", "charms-phone-cases", "💄", 5),
]

CARE = "Hand wash gently in cold water and dry flat. Do not wring or tumble dry."

# price None = not stated on Instagram -> created hidden until a price is set.
PRODUCTS = [
    dict(
        slug="fuzzy-shell-shawl", name="Fuzzy Shell Shawl", cat="winter-wear",
        price="1250", post="reel/Dge-9dEBg5G",
        short="A soft, fuzzy shell-stitch shawl to wrap yourself in clouds this winter.",
        flags=("is_new_arrival", "is_trending"),
    ),
    dict(
        slug="daisy-lace-top", name="The Daisy Lace Top", cat="tops",
        price="2999", post="p/DgU3OsMEoEa",
        short="Delicate floral openwork top, made to order in your size and shade.",
        long=(
            "Handmade stitch by stitch with delicate floral openwork, designed to be your new "
            "favourite layering piece all year round. Shown in a dreamy vanilla / light buttercream shade.\n\n"
            "Made to order and customisable:\n"
            "• Season: lightweight breathable cotton for summer, or cosy acrylic / wool for winter.\n"
            "• Shade: the signature vanilla, or any colour you like.\n"
            "• Fit: custom-sized just for you — we'll ask for a few measurements after you order.\n\n"
            "Price ₹2999 for sizes XS–L; ₹3499 for plus sizes (we'll confirm the difference with you)."
        ),
        flags=("is_featured", "is_best_seller", "is_new_arrival"),
    ),
    dict(
        slug="evil-eye-zipper-pouch", name="Evil Eye Zipper Pouch", cat="bags-pouches",
        price="449", post="reel/De_oy83xAGG",
        short="A handy little nazarbattu zipper pouch to keep the bad vibes away. 🧿",
        flags=("is_best_seller",),
    ),
    dict(
        slug="midnight-sunflowers-phone-case", name="Midnight Sunflowers Phone Case",
        cat="charms-phone-cases", price="749", post="reel/De2JsMsyIL0",
        short="A crochet phone case with sunflowers blooming on a midnight sky. 🌌🌻",
        flags=("is_trending",),
    ),
    dict(
        slug="cozy-cloud-stole", name="Cozy Cloud Stole", cat="winter-wear",
        price=None, post="reel/Dgj8eKJh1Z1",
        short="The coziest stole for winter — yarn turned into a soft, warm cloud. ☁️",
        flags=("is_new_arrival",),
    ),
    dict(
        slug="handmade-winter-muffler", name="Handmade Winter Muffler", cat="winter-wear",
        price=None, post="reel/De6ZZQkRUh4",
        short="Extra warm because it's handmade — the perfect winter gift for loved ones. 🧣",
        flags=(),
    ),
    dict(
        slug="apple-coaster", name="Apple Coaster", cat="coasters",
        price=None, post="reel/DfuZuuTS12a",
        short="Meet your friendly deskmate — a cheerful crochet apple coaster. 🍎",
        flags=(),
    ),
    dict(
        slug="fruit-coasters", name="Fruit Coasters", cat="coasters",
        price=None, post="reel/Dfh5qR8SRfs",
        short="Juicy fruit coasters, packed by hand in a happy little parcel.",
        flags=(),
    ),
    dict(
        slug="sunflower-bouquet-coaster", name="Convertible Sunflower Bouquet Coaster",
        cat="coasters", price=None, post="reel/De4ExFVSObL",
        short="A sunflower bouquet that turns into coasters. 🌻",
        flags=(),
    ),
    dict(
        slug="stethoscope-lippie-pouch-charm", name="Stethoscope Lippie Pouch Bag Charm",
        cat="charms-phone-cases", price=None, post="reel/DfJ8EAGy4fb",
        short="A stethoscope-themed lippie pouch charm for your bag. 💄🩺",
        flags=(),
    ),
]


def _photo_url(slug: str) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/ig/{slug}.jpg"


def _photo_exists(url: str) -> bool:
    """True only for a real image (the site answers missing files with its HTML page)."""
    try:
        with urlopen(Request(url, method="HEAD", headers={"User-Agent": "vll-bootstrap"}), timeout=8) as r:
            return r.status == 200 and r.headers.get("Content-Type", "").startswith("image/")
    except Exception:
        return False


def _create_catalog(db) -> None:
    cats = {}
    for name, slug, emoji, sort in CATEGORIES:
        cat = db.query(Category).filter_by(slug=slug).first()
        if not cat:
            cat = Category(name=name, slug=slug, emoji=emoji, sort_order=sort)
            db.add(cat)
            db.flush()
        cats[slug] = cat

    for p in PRODUCTS:
        if db.query(Product).filter_by(slug=p["slug"]).first():
            continue
        long = p.get("long") or (
            f"{p['short']}\n\nHandmade to order by Viku in small batches — every piece is a little "
            "different. Want a different colour? Mention it at checkout or DM us on Instagram."
        )
        db.add(Product(
            name=p["name"], slug=p["slug"],
            price=Decimal(p["price"] or "0"),
            short_description=p["short"],
            long_description=f"{long}\n\nSee it on Instagram: {IG}/{p['post']}/",
            category_id=cats[p["cat"]].id,
            stock=10,
            material="Handmade crochet",
            care_instructions=CARE,
            is_published=p["price"] is not None,
            tags=["handmade", "crochet", "instagram"],
            meta_title=p["name"], alt_text=p["name"],
            **{f: True for f in p["flags"]},
        ))

    db.add(HomepageSection(key=MARKER_KEY, title="Instagram import done", content={}, is_active=False))
    print(f"Instagram import: added {len(CATEGORIES)} categories and {len(PRODUCTS)} products.")


def _attach_photos(db) -> None:
    for p in PRODUCTS:
        product = db.query(Product).filter_by(slug=p["slug"]).first()
        if not product or product.images:
            continue
        url = _photo_url(p["slug"])
        if _photo_exists(url):
            db.add(ProductImage(product_id=product.id, url=url, is_primary=True,
                                sort_order=0, alt_text=p["name"]))
            print(f"Instagram import: photo added for {p['slug']}")


def main() -> None:
    db = SessionLocal()
    try:
        if not db.query(HomepageSection).filter_by(key=MARKER_KEY).first():
            _create_catalog(db)
            db.flush()
        _attach_photos(db)
        db.commit()
    except Exception as exc:  # never block the site from starting
        db.rollback()
        print(f"Instagram import skipped: {exc}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
