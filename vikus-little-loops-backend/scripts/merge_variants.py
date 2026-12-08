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


# Round 2: the single coasters become one product, one design per option.
# Sets and bouquets (fruit set, lily/gardenia/sunflower bouquets, bear pair) stay separate.
GROUPS_V2 = [
    ("apple-coaster", "crochet-coaster", "Crochet Coaster", "Design",
     "Pick your favourite crochet coaster — fruity, flowery or cute. 🍎🍋🌻",
     [("apple-coaster", "Apple", "129", "apple-coaster"),
      ("lemon-coaster", "Lemon", "99", "lemon-coaster-p1"),
      ("tomato-coaster", "Tomato", "109", "tomato-coaster-p1"),
      ("strawberry-coaster", "Strawberry", "119", "strawberry-coaster"),
      ("orange-coaster", "Orange", "169", "orange-coaster"),
      ("mango-coaster", "Mango", "179", "mango-coaster"),
      ("blueberry-coaster", "Blueberry", "149", "blueberry-coaster"),
      ("sunflower-coaster", "Sunflower", "99", "sunflower-coaster-p1"),
      ("snowflake-coaster", "Snowflake", "99", "snowflake-coaster"),
      ("pumpkin-coaster", "Pumpkin", "200", "pumpkin-coaster"),
      ("kitty-coaster", "Kitty", "200", "kitty-coaster")]),
]
LONG_V2 = {
    "crochet-coaster": (
        "A handmade crochet coaster for your chai or coffee — choose a design above: apple, lemon, "
        "tomato, strawberry, orange, mango, blueberry, sunflower, snowflake, pumpkin or kitty.\n\n"
        "Handmade to order by Viku in small batches — every piece is a little different. Want a "
        "different colour? Mention it at checkout or DM us on Instagram."
    ),
}

ROUNDS = [(MARKER_KEY, GROUPS, {}), ("merge_variants_v2_coasters", GROUPS_V2, LONG_V2)]


def main() -> None:
    for marker, groups, longs in ROUNDS:
        db = SessionLocal()
        try:
            if db.query(HomepageSection).filter_by(key=marker).first():
                continue
            for group in groups:
                _merge_group(db, *group)
            db.flush()  # the session doesn't autoflush; save renamed slugs before looking them up
            for slug, text in longs.items():
                product = db.query(Product).filter_by(slug=slug).first()
                if product:
                    product.long_description = text
            db.add(HomepageSection(key=marker, title="Size/option merge done", content={}, is_active=False))
            db.commit()
        except Exception as exc:  # never block the site from starting
            db.rollback()
            print(f"Merge {marker} skipped: {exc}")
        finally:
            db.close()


if __name__ == "__main__":
    main()
