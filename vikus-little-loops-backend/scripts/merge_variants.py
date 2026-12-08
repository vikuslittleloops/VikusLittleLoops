"""Merge products that were listed once per size/option into one product with options.

Runs on every deploy (from bootstrap_db) and does its work once, guarded by a
marker row. For each group the first listed product is kept (so its id, reviews
and past orders stay attached), renamed, and given one option per member at that
member's price. The other members are hidden, not deleted, so order history
that points at them stays intact.
"""
from decimal import Decimal

from app.core.database import SessionLocal
from app.models.catalog import Inventory, Product, ProductImage, ProductVariant
from app.models.content import HomepageSection

MARKER_KEY = "merge_variants_v1"
IG = "https://vikuslittleloops.com/ig"

# (kept slug, new slug, new name, option label, short description,
#  [(member slug, option name, price, option photo or None), ...])
GROUPS = [
    ("rose-bag-small", "rose-bag", "Rose Bag", "Size",
     "A layered rose bag in three sizes — small, medium or large.",
     [("rose-bag-small", "Small", "699", "rose-bag-small"),
      ("rose-bag-medium", "Medium", "1399", "rose-bag-medium"),
      ("rose-bag-large", "Large", "1599", "rose-bag-large")]),
    ("five-flower-bouquet", "forever-flowers-bouquet", "Forever Flowers Bouquet", "Flowers",
     "A bouquet of forever flowers that never wilt — choose five or ten blooms.",
     [("five-flower-bouquet", "5 flowers", "949", "five-flower-bouquet"),
      ("ten-flower-bouquet", "10 flowers", "1799", "ten-flower-bouquet")]),
    ("cat-ear-fur-beanie", "cat-ear-fur-beanie", "Cat Ear Fur Beanie", "Colour",
     "A fluffy faux-fur beanie with cat ears. 🐱 Snowy white, or tell us your colour at checkout.",
     [("cat-ear-fur-beanie-white", "White", "1600", "cat-ear-fur-beanie-white-p1"),
      ("cat-ear-fur-beanie", "Other colours", "1100", None)]),
    ("musical-note-keyring", "musical-note-charm", "Musical Note Charm", "Style",
     "A crochet musical note 🎵 — as a keyring, a phone charm or a bag charm.",
     [("musical-note-keyring", "Keyring", "79", "musical-note-keyring"),
      ("musical-note-phone-charm", "Phone Charm", "149", "musical-note-phone-charm"),
      ("musical-note-bagcharm", "Bag Charm", "199", "musical-note-bagcharm")]),
]


def _merge_group(db, keep_slug, new_slug, name, label, short, members) -> None:
    keep = db.query(Product).filter_by(slug=keep_slug).first()
    if not keep:
        print(f"Merge: {keep_slug} not found, skipped")
        return
    if keep.variants:
        print(f"Merge: {keep_slug} already has options, skipped")
        return
    if new_slug != keep_slug and db.query(Product).filter_by(slug=new_slug).first():
        print(f"Merge: slug {new_slug} already taken, skipped")
        return
    products = {s: db.query(Product).filter_by(slug=s).first() for s, *_ in members}

    # Gather every member's photos onto the kept product, without repeats.
    seen = {im.url for im in keep.images}
    order = len(keep.images)
    for slug, *_ in members:
        member = products.get(slug)
        if not member or member.id == keep.id:
            continue
        for im in member.images:
            if im.url in seen:
                continue
            seen.add(im.url)
            db.add(ProductImage(product_id=keep.id, url=im.url, alt_text=f"{name} — {im.alt_text or ''}".rstrip(" —"),
                                is_primary=False, sort_order=order))
            order += 1

    prices = []
    for slug, option, price, photo in members:
        variant = ProductVariant(
            product_id=keep.id, variant_name=option, color_label=label,
            image_url=f"{IG}/{photo}.jpg" if photo else None,
            sku=f"{new_slug}-{option}".lower().replace(" ", "-"),
            price_override=Decimal(price),
        )
        db.add(variant)
        db.flush()
        db.add(Inventory(variant_id=variant.id, quantity=10))
        prices.append(Decimal(price))

    keep.slug = new_slug
    keep.name = name
    keep.meta_title = name
    keep.alt_text = name
    keep.short_description = short
    keep.price = min(prices)  # the "From" price on the shop grid
    keep.discount_percent = 0
    keep.is_published = True
    keep.stock = max(keep.stock, 10)
    for slug, *_ in members:
        member = products.get(slug)
        if member and member.id != keep.id:
            member.is_published = False
    print(f"Merge: {name} now has {len(members)} {label.lower()} options")


def main() -> None:
    db = SessionLocal()
    try:
        if db.query(HomepageSection).filter_by(key=MARKER_KEY).first():
            return
        for group in GROUPS:
            _merge_group(db, *group)
        db.add(HomepageSection(key=MARKER_KEY, title="Size/option merge done", content={}, is_active=False))
        db.commit()
    except Exception as exc:  # never block the site from starting
        db.rollback()
        print(f"Merge skipped: {exc}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
