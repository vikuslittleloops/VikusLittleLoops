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


# ---- Round 2: everything else found on the Instagram posts and reels ----
MARKER_KEY_V2 = "instagram_import_v2"

CATEGORIES_V2 = [
    ("Earrings & Jewellery", "earrings-jewellery", "💍", 6),
    ("Hair Accessories", "hair-accessories", "🎀", 7),
    ("Flowers & Bouquets", "flowers-bouquets", "🌷", 8),
    ("Decor & Desk Buddies", "decor-desk", "🐙", 9),
    ("Gifts & Hampers", "gifts-hampers", "🎁", 10),
]

# slug, name, category, price (None = hidden until priced), post, short description
_V2 = [
    # Earrings & jewellery
    ("aurora-bracelet-pink", "Aurora Sakura Bracelet (Pink)", "earrings-jewellery", "249", "p/DWGb5j2EcBg", "Adjustable pink sakura bracelet finished with pearl drops. 🌸"),
    ("cinderella-bracelet-blue", "Cinderella Sakura Bracelet (Blue)", "earrings-jewellery", "249", "p/DWGb5j2EcBg", "Adjustable royal-blue sakura bracelet with pearl drops. 💙"),
    ("aurora-earrings", "Aurora Sakura Earrings", "earrings-jewellery", "139", "p/DWGb5j2EcBg", "Pink cherry-blossom earrings on gold-tone hooks."),
    ("aurora-headband-choker", "Aurora Sakura Headband / Choker", "earrings-jewellery", "299", "p/DWGb5j2EcBg", "A sakura chain you can wear as a headband or a choker."),
    ("sakura-headband-choker", "Sakura Headband / Choker", "earrings-jewellery", "300", "p/DVssJ_JESOX", "Pink blossoms all in a row — wear it in your hair or around your neck."),
    ("sakura-earrings", "Sakura Earrings", "earrings-jewellery", "200", "p/DVp4TzNkfui", "Soft pink sakura earrings for a dreamy spring look."),
    ("sakura-bracelet", "Sakura Bracelet", "earrings-jewellery", "200", "p/DVp4TzNkfui", "A chunky sakura bracelet to match your earrings."),
    ("sakura-ring", "Sakura Ring", "earrings-jewellery", "100", "p/DViP_I7kf37", "A single crochet cherry blossom for your finger."),
    ("cherry-blossom-ring-bracelet", "Cherry Blossom Ring Bracelet", "earrings-jewellery", "300", "p/DViP_I7kf37", "A ring and bracelet joined by a blossom chain — hand jewellery in bloom."),
    ("cherry-blossom-earrings", "Cherry Blossom Earrings", "earrings-jewellery", "139", "p/DVfyo06EcNi", "Pink cherry blossoms with red centres on gold-tone hooks."),
    ("blue-cherry-blossom-bracelet", "Adjustable Blue Sakura Bracelet", "earrings-jewellery", "249", "reel/DWG3Fi6kZVu", "Deep-blue sakura flowers with white centres; adjustable tie."),
    ("red-pearls-earrings", "Red Pearls Earrings", "earrings-jewellery", "99", "p/DdBWPCOETVn", "Bold red round crochet earrings."),
    ("cinderella-earrings", "Cinderella Earrings", "earrings-jewellery", "109", "p/Dc8i0F7EnVJ", "Bright blue flower earrings fit for a ball."),
    ("pink-diamonds-earrings", "Pink Diamonds Earrings", "earrings-jewellery", "109", "p/DcskbLtEaa4", "Hot-pink hexagon earrings with a lacy centre."),
    ("pearl-noir-earrings", "Pearl Noir Earrings", "earrings-jewellery", "129", "p/DciA17_EY-g", "Black crochet shell earrings with a pearl."),
    ("sunflower-earrings", "Sunflower Earrings", "earrings-jewellery", "149", "p/DcQpsUbkT6p", "Little sunflowers to brighten your day. 🌻"),
    ("blush-blossom-earrings", "Blush Blossom Earrings", "earrings-jewellery", "139", "p/DcOWlh4kVRu", "Blush-pink half-moon blossom earrings."),
    ("micro-crochet-ring", "Micro Crochet Flower Ring", "earrings-jewellery", "499", "p/DXBR7GQkST-", "A tiny white flower ring made with micro crochet."),
    ("customisable-earrings", "Customisable Earrings", "earrings-jewellery", None, "p/DVV_0WMEXhu", "Earrings made in the colours and shapes you choose."),
    ("sunflower-earrings-choker-set", "Sunflower Earrings & Choker Set", "earrings-jewellery", "299", "p/DUzqUwwERre", "Matching sunflower earrings and choker."),
    # Hair accessories
    ("sakura-hair-clips", "Sakura Hair Clips", "hair-accessories", "200", "p/DVssJ_JESOX", "Pink sakura hair clips."),
    ("bow-hairclip", "Bow Hair Clip", "hair-accessories", "99", "p/DWBpNKNEUlo", "A sweet crochet bow on a clip."),
    ("sunflower-hanging-hairtie", "Sunflower Hanging Hair Tie", "hair-accessories", "199", "p/DWlGKuWEZed", "A hair tie with a bow and a dangling sunflower."),
    ("tulip-scrunchie", "Tulip Scrunchie", "hair-accessories", "149", "p/DUnVvglkZt4", "A puffy tulip-stitch scrunchie."),
    ("two-color-scrunchie", "Two-Colour Scrunchie", "hair-accessories", "149", "p/DWQnfYtEfBr", "A ruffled scrunchie with a contrast edge."),
    ("mesh-headband", "Mesh Headband", "hair-accessories", "299", "reel/DdJYFe6SqhZ", "A lacy mesh tie-up headband."),
    ("sunflower-clips-headband-set", "Sunflower Clips & Headband Set", "hair-accessories", "299", "p/DUzqUwwERre", "Sunflower hair clips with a matching headband."),
    ("two-in-one-bandana", "2-in-1 Bandana", "hair-accessories", "399", "p/DW3bPF_kUyr", "A crochet bandana you can wear two ways."),
    ("hairband-jeans-belt", "Hairband / Jeans Belt", "hair-accessories", "189", "p/DWX-CBRkSgu", "Wear it as a hairband or thread it through your jeans."),
    ("mini-luffy-hat-hairclip", "Mini Straw Hat Hair Clip", "hair-accessories", "99", "p/DXJCwqzEQDH", "A teeny straw hat on a hair clip."),
    # Winter wear
    ("crochet-cap", "Crochet Cap", "winter-wear", "599", "p/DWDyBZQEYtj", "A ribbed cap — pair it with the matching muffler."),
    ("crochet-beanie", "Crochet Beanie", "winter-wear", "600", "p/DVBp4JekTN5", "A slouchy ribbed beanie for chilly days."),
    ("cat-ear-fur-beanie", "Cat Ear Fur Beanie", "winter-wear", "1100", "p/DUw8uPLkUlQ", "A fluffy beanie with cat ears. 🐱"),
    ("cat-ear-fur-beanie-white", "Cat Ear Fur Beanie (White)", "winter-wear", "1600", "p/DUw8uPLkUlQ", "The cat ear beanie in snowy white faux fur."),
    ("wrist-warmers", "Wrist Warmers", "winter-wear", "400", "p/DUX9fIYkWjV", "Fingerless wrist warmers — the warmth in the world."),
    # Charms & phone cases
    ("tulip-keyring", "Tulip Keyring", "charms-phone-cases", "149", "p/DVLt_Y0kaPL", "Two little tulips on a keyring."),
    ("tulip-bagcharm", "Tulip Bag Charm", "charms-phone-cases", None, "p/DVYwLk6ETYR", "White tulips with leaves to hang on your bag."),
    ("sunflower-bagcharm", "Sunflower Bag Charm", "charms-phone-cases", "249", "p/DUudrxXkSv2", "A sunny bag charm. 🌻"),
    ("versatile-bag-charm", "Versatile Sunflower Charm", "charms-phone-cases", "250", "reel/DUgcHCuktYX", "Bag charm, curtain tie, gift topper — one sunflower, many uses."),
    ("octopus-charm", "Octopus Charm", "charms-phone-cases", "329", "reel/DeCInZfSPg_", "A squishy baby octopus charm with beads."),
    ("octopus-keyring", "Octopus Keyring", "charms-phone-cases", "229", "reel/DeCInZfSPg_", "A baby octopus on a keyring."),
    ("musical-note-keyring", "Musical Note Keyring", "charms-phone-cases", "79", "p/DcWAebnEmO1", "A musical note on a ball-chain keyring. 🎵"),
    ("musical-note-phone-charm", "Musical Note Phone Charm", "charms-phone-cases", "149", "p/DcV--bJkrYb", "A beaded musical note phone charm."),
    ("musical-note-bagcharm", "Musical Note Bag Charm", "charms-phone-cases", "199", "p/DcV96jdkpOi", "A musical note bag charm with a star clasp."),
    ("star-bow-bag-charm", "Star Bow Bag Charm", "charms-phone-cases", "179", "p/DbK0jTCRS9G", "A cream bow with a star clasp and pearls."),
    ("whimsy-bow-phone-charm", "Whimsy Bow Phone Charm", "charms-phone-cases", "139", "p/DbDbf-wEY_a", "A dainty bow phone charm."),
    ("cross-bookmark-bagcharm", "Cross Bookmark / Bag Charm", "charms-phone-cases", "119", "p/DXTQ9T2ERE2", "A lacy cross — use it as a bookmark or a bag charm."),
    ("narutomaki-cable-organiser", "Cable Organiser", "charms-phone-cases", "79", "reel/DddgQkUR__3", "The cutest way to keep your cables tidy."),
    ("pinteresty-phone-case", "Bow Phone Case", "charms-phone-cases", None, "p/DaHtrh2x6Uq", "A pink crochet phone case with a big white bow."),
    ("spiderman-earbuds-case", "Spider Earbuds Case", "charms-phone-cases", None, "reel/DYfX5A1v-6z", "A red earbuds case with a superhero mask."),
    ("mini-luffy-hat-bagcharm", "Mini Straw Hat Bag Charm", "charms-phone-cases", "99", "p/DXJCwqzEQDH", "A teeny straw hat for your bag."),
    # Bags & pouches
    ("popcorn-tote", "Popcorn Stitch Tote", "bags-pouches", "2000", "p/DUsz_pCEXyr", "A bobbly popcorn-stitch shoulder tote with a sunflower."),
    ("mini-drawstring-pouch", "Mini Drawstring Pouch", "bags-pouches", "200", "p/DUfIzB6kSQv", "A small drawstring pouch for your bits and bobs."),
    ("bow-pouch", "Bow Pouch", "bags-pouches", "349", "reel/DdG27gGSap3", "A white pouch with a pink edge and bow."),
    ("cutesy-drawstring-pouch", "Cutesy Drawstring Pouch", "bags-pouches", "299", "reel/DZFiivByVcl", "A pink drawstring pouch with flower toggles."),
    ("tomato-drawstring-pouch", "Tomato Drawstring Pouch", "bags-pouches", None, "p/DbcnWvYEbXg", "A drawstring pouch with a little tomato. 🍅"),
    ("rose-bag-small", "Rose Bag (Small)", "bags-pouches", "699", "p/DX82xOREfaK", "A layered rose bag — small."),
    ("rose-bag-medium", "Rose Bag (Medium)", "bags-pouches", "1399", "p/DX82xOREfaK", "A layered rose bag — medium."),
    ("rose-bag-large", "Rose Bag (Large)", "bags-pouches", "1599", "p/DX82xOREfaK", "A layered rose bag — large."),
    ("phone-bag", "Phone Sling Bag", "bags-pouches", "550", "p/DWLoKwQETUY", "A crossbody phone bag with a button flap."),
    ("garden-phone-bag", "Garden Phone Bag", "bags-pouches", None, "p/DZ78q6Jkhxf", "A green phone bag with a big flower and a clover."),
    ("specs-case", "Specs Case", "bags-pouches", "349", "p/DWgH3ADkSwP", "A sunflower or kiwi case for your glasses."),
    ("card-wallet", "Card Wallet", "bags-pouches", "379", "reel/DY1Ru2QRPc3", "A card wallet with a pink bow."),
    ("hello-kitty-specs-holder", "Kitty Specs Holder", "bags-pouches", "400", "p/DUiZ4RIEbgj", "A kitty-face holder for your glasses."),
    # Coasters
    ("kitty-coaster", "Kitty Coaster", "coasters", "200", "p/DUd3Ma_kl4s", "A cat-shaped coaster / trinket tray."),
    ("bear-coasters-pair", "Bear Coasters (Pair)", "coasters", "250", "p/DUYjFA6kl-t", "Two teddy-bear coasters."),
    ("pumpkin-coaster", "Pumpkin Coaster", "coasters", None, "p/DUbIWQ8ktf3", "A cheerful pumpkin coaster. 🎃"),
    ("lily-bouquet-coaster", "Lily Bouquet Coaster", "coasters", "449", "reel/Dej4jIdScx_", "A lily bouquet that's also a coaster."),
    ("gardenia-bouquet-coaster", "Gardenia Bouquet Coaster", "coasters", "199", "reel/DdjFl63yQfb", "Pretty AND useful — a gardenia bouquet coaster."),
    ("snowflake-coaster", "Snowflake Coaster", "coasters", "99", "reel/DdETvy1SnmP", "A lacy snowflake coaster. ❄️"),
    ("lemon-coaster", "Lemon Coaster", "coasters", "99", "p/Da5at07kanY", "A zesty lemon coaster. 🍋"),
    ("tomato-coaster", "Tomato Coaster", "coasters", "109", "p/DbxJAsjkTF-", "A juicy tomato coaster. 🍅"),
    ("blueberry-coaster", "Blueberry Coaster", "coasters", "149", "reel/DeWp-bbSOMm", "A blueberry coaster from the fruit collection."),
    ("mango-coaster", "Mango Coaster", "coasters", "179", "reel/DeWp-bbSOMm", "A mango coaster from the fruit collection. 🥭"),
    ("strawberry-coaster", "Strawberry Coaster", "coasters", "119", "reel/DeWp-bbSOMm", "A strawberry coaster from the fruit collection. 🍓"),
    ("orange-coaster", "Orange Coaster", "coasters", "169", "reel/DeWp-bbSOMm", "An orange slice coaster from the fruit collection. 🍊"),
    ("sunflower-coaster", "Sunflower Coaster", "coasters", None, "p/DUdzmPqEk3B", "A frilly sunflower coaster for your chai. 🌻"),
    # Flowers & bouquets
    ("forever-tulip", "Forever Tulip", "flowers-bouquets", "200", "p/DU-73PMEX9z", "A single tulip that never wilts. 🌷"),
    ("two-tulip-bouquet", "Two Tulip Bouquet", "flowers-bouquets", "379", "p/DWTJ5z_ERz7", "Two tulips and a little flower, wrapped up."),
    ("five-flower-bouquet", "Forever Flowers Bouquet (5)", "flowers-bouquets", "949", "reel/DWs0gsuEZ8X", "A bouquet of five forever flowers."),
    ("ten-flower-bouquet", "Forever Flowers Bouquet (10)", "flowers-bouquets", "1799", "reel/DWs0gsuEZ8X", "A bouquet of ten forever flowers."),
    ("tulip-pot", "Tulip Pot", "flowers-bouquets", "349", "p/DXOGqNhkVIc", "A smiley pot with a tulip that lasts forever."),
    ("sunflower-pot", "Sunflower Pot Deskmate", "flowers-bouquets", "349", "p/DWx9cBiEa-V", "A smiley pot with a big sunflower."),
    ("rose-bud-bouquet", "Rose Bud Bouquet", "flowers-bouquets", "249", "reel/DdTPIZXRCpV", "A bunch of little crochet roses."),
    ("crochet-rose", "Crochet Rose", "flowers-bouquets", None, "p/DUfJlBkkXL7", "A single crochet rose."),
    # Decor & desk buddies
    ("baby-krishna", "Baby Krishna", "decor-desk", "899", "p/DYJTXj0EYZ3", "A crochet baby Krishna with a peacock-feather crown."),
    ("hanuman-ji-showpiece", "Hanuman Ji Showpiece", "decor-desk", "799", "reel/Dd3Rb4dxx3G", "A crochet Hanuman ji for your shelf."),
    ("hanuman-ji-car-hanging", "Hanuman Ji Car Hanging", "decor-desk", "849", "reel/Dd3Rb4dxx3G", "A crochet Hanuman ji to hang in your car."),
    ("butterfly-wind-chime", "Butterfly Wind Chime", "decor-desk", "459", "p/DYZwh1fEZ7c", "A pink butterfly with dangling flowers."),
    ("mini-octopus-deskmate", "Mini Octopus Deskmate", "decor-desk", "229", "p/DYl03yTkU4b", "A pink octopus to keep you company at your desk. 🐙"),
    ("morpankh-bookmark", "Morpankh Bookmark", "decor-desk", "249", "p/DXitxCFkQLq", "A peacock-feather bookmark."),
    ("mini-luffy-hat", "Mini Straw Hat", "decor-desk", "79", "p/DXJCwqzEQDH", "A teeny crochet straw hat."),
    # Gifts & hampers
    ("sunflower-hamper", "Sunflower Hamper", "gifts-hampers", "1200", "p/DU5DOUokY8f", "Bag charm, earrings, clips, pouch, choker and coaster — all sunflowers."),
    ("gift-combo", "Sunflower Gift Combo", "gifts-hampers", "500", "p/DUk1pjnkRuB", "A sunflower combo, ready to gift."),
    ("birthday-hamper", "Birthday Hamper", "gifts-hampers", "1899", "reel/DWhOPwNkm8J", "A birthday box full of crochet goodies."),
]

PRODUCTS_V2 = [
    dict(slug=s, name=n, cat=c, price=pr, post=po, short=sh, flags=())
    for s, n, c, pr, po, sh in _V2
]

# Prices found later for round-1 products that were created hidden.
PRICE_UPDATES = {
    "handmade-winter-muffler": "799",
    "apple-coaster": "129",
    "fruit-coasters": "950",
    "sunflower-bouquet-coaster": "199",
}


# Round 3: Viku's own product photos (from her photo folder).
MARKER_KEY_V3 = "own_photos_v3"

PRODUCTS_V3 = [
    dict(slug="cherry-bow-phone-case", name="Cherry Bow Phone Case", cat="charms-phone-cases",
         price="749", post="", flags=(),
         short="A cherry-red crochet phone case with a cream scalloped border and a big cream bow.",
         long="A cherry-red crochet phone case with a cream scalloped border and a big cream bow — "
              "soft, grippy and very coquette.\n\nHandmade to order by Viku — tell us your phone model "
              "at checkout. Want a different colour? Mention it at checkout or DM us on Instagram."),
    dict(slug="baby-blue-bow-phone-case", name="Baby Blue Bow Phone Case", cat="charms-phone-cases",
         price="749", post="", flags=(),
         short="A baby-blue crochet phone case with pink scalloped edges and a sweet bow.",
         long="A baby-blue crochet phone case with pink scalloped edges and a sweet bow.\n\n"
              "Handmade to order by Viku — tell us your phone model at checkout. Want a different "
              "colour? Mention it at checkout or DM us on Instagram."),
]

# slug -> photo names in /ig/ (first one becomes the main photo).
OWN_PHOTOS = {
    "cherry-bow-phone-case": ["cherry-bow-phone-case-p1", "cherry-bow-phone-case-p2", "cherry-bow-phone-case-p3"],
    "baby-blue-bow-phone-case": ["baby-blue-bow-phone-case-p1", "baby-blue-bow-phone-case-p2"],
    "bear-coasters-pair": ["bear-coasters-pair-p1", "bear-coasters-pair-p2"],
    "lemon-coaster": ["lemon-coaster-p1", "lemon-coaster-p2"],
    "tomato-coaster": ["tomato-coaster-p1", "tomato-coaster-p2"],
    "sunflower-coaster": ["sunflower-coaster-p1", "sunflower-coaster-p2", "sunflower-coaster-p3"],
    "pinteresty-phone-case": ["pinteresty-phone-case-p1"],
    "garden-phone-bag": ["garden-phone-bag-p1"],
    "cat-ear-fur-beanie-white": ["cat-ear-fur-beanie-white-p1"],
    "crochet-cap": ["crochet-cap-p1"],
    "handmade-winter-muffler": ["handmade-winter-muffler-p1"],
    "rose-bag-small": ["rose-bag-p1"],
    "rose-bag-medium": ["rose-bag-p1"],
    "rose-bag-large": ["rose-bag-p1"],
    "midnight-sunflowers-phone-case": ["midnight-sunflowers-phone-case-p1",
                                       "midnight-sunflowers-phone-case-p2",
                                       "midnight-sunflowers-phone-case-p3"],
}


def _attach_own_photos(db) -> bool:
    """Put Viku's own photos first (main photo); older photos stay as extras.
    Returns True once every product has its photos."""
    all_done = True
    for slug, names in OWN_PHOTOS.items():
        product = db.query(Product).filter_by(slug=slug).first()
        if not product:
            continue
        urls = [_photo_url(n) for n in names]
        existing = db.query(ProductImage).filter_by(product_id=product.id).all()
        have = {img.url for img in existing}
        missing = [u for u in urls if u not in have]
        if not missing:
            continue
        if not all(_photo_exists(u) for u in missing):
            all_done = False  # site not deployed yet; try again next start
            continue
        for img in existing:
            if img.url not in urls:
                img.is_primary = False
                img.sort_order = (img.sort_order or 0) + len(urls)
        for i, u in enumerate(urls):
            if u in have:
                continue
            db.add(ProductImage(product_id=product.id, url=u, is_primary=(i == 0),
                                sort_order=i, alt_text=product.name))
        print(f"Own photos: {len(missing)} added for {slug}")
    return all_done


def _photo_url(slug: str) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/ig/{slug}.jpg"


def _photo_exists(url: str) -> bool:
    """True only for a real image (the site answers missing files with its HTML page)."""
    try:
        with urlopen(Request(url, method="HEAD", headers={"User-Agent": "vll-bootstrap"}), timeout=8) as r:
            return r.status == 200 and r.headers.get("Content-Type", "").startswith("image/")
    except Exception:
        return False


def _create_catalog(db, categories=CATEGORIES, products=PRODUCTS, marker=MARKER_KEY) -> None:
    cats = {}
    for name, slug, emoji, sort in categories:
        cat = db.query(Category).filter_by(slug=slug).first()
        if not cat:
            cat = Category(name=name, slug=slug, emoji=emoji, sort_order=sort)
            db.add(cat)
            db.flush()
        cats[slug] = cat

    for p in products:
        if p["cat"] not in cats:
            cats[p["cat"]] = db.query(Category).filter_by(slug=p["cat"]).first()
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
            long_description=f"{long}\n\nSee it on Instagram: {IG}/{p['post']}/" if p["post"] else long,
            category_id=cats[p["cat"]].id if cats.get(p["cat"]) else None,
            stock=10,
            material="Handmade crochet",
            care_instructions=CARE,
            is_published=p["price"] is not None,
            tags=["handmade", "crochet", "instagram"],
            meta_title=p["name"], alt_text=p["name"],
            **{f: True for f in p["flags"]},
        ))

    db.add(HomepageSection(key=marker, title="Instagram import done", content={}, is_active=False))
    print(f"Instagram import ({marker}): {len(categories)} categories, {len(products)} products.")


def _apply_price_updates(db) -> None:
    """Price + publish round-1 products that are still hidden at price 0 (admin edits win)."""
    for slug, price in PRICE_UPDATES.items():
        product = db.query(Product).filter_by(slug=slug).first()
        if product and not product.is_published and not product.price:
            product.price = Decimal(price)
            product.is_published = True
            print(f"Instagram import: priced {slug} at {price}")


def _attach_photos(db) -> None:
    for p in PRODUCTS + PRODUCTS_V2:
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
        if not db.query(HomepageSection).filter_by(key=MARKER_KEY_V2).first():
            _create_catalog(db, CATEGORIES_V2, PRODUCTS_V2, MARKER_KEY_V2)
            _apply_price_updates(db)
            db.flush()
        _attach_photos(db)
        if not db.query(HomepageSection).filter_by(key=MARKER_KEY_V3).first():
            if not db.query(HomepageSection).filter_by(key=MARKER_KEY_V3 + "_products").first():
                _create_catalog(db, [], PRODUCTS_V3, MARKER_KEY_V3 + "_products")
                db.flush()
            if _attach_own_photos(db):
                db.add(HomepageSection(key=MARKER_KEY_V3, title="Own photos done", content={}, is_active=False))
        db.commit()
    except Exception as exc:  # never block the site from starting
        db.rollback()
        print(f"Instagram import skipped: {exc}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
