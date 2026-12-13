// Search wording shared by the live site (React) and the build-time page
// generator (scripts/prerender.mjs), so what Google and AI assistants read in
// the HTML is exactly what shoppers see. Plain JS on purpose: no imports.

export const SITE_NAME = "Viku's Little Loops";
export const SITE_URL = "https://vikuslittleloops.com";
export const INSTAGRAM_URL = "https://www.instagram.com/vikuslittleloops/";
export const MAKER = "Varnika Agarwal";

export const HOME_TITLE = "Handmade Crochet Gifts, Flower Bouquets & Phone Cases in India | Viku's Little Loops";
export const HOME_DESCRIPTION =
  "Shop handmade crochet gifts online in India — forever flower bouquets, gift hampers, crochet phone cases (mobile covers), bags, earrings, hair accessories and more. Made to order with free gift wrapping.";

export const SHOP_TITLE = "Shop Handmade Crochet Gifts Online — Bouquets, Hampers, Phone Cases | Viku's Little Loops";
export const SHOP_DESCRIPTION =
  "Browse every handmade crochet piece: flower bouquets, gift hampers, crochet mobile covers, bag charms, bags & pouches, earrings, scrunchies, beanies and coasters. Free delivery over ₹499 in India.";

// One entry per category slug. `title` is for the browser tab / Google result,
// `h1` is the page heading, `intro` is the visible paragraph on the category page.
export const CATEGORY_SEO = {
  "flowers-bouquets": {
    title: "Crochet Flower Bouquets — Forever Flowers That Never Wilt",
    h1: "Crochet Flowers & Bouquets",
    intro:
      "Handmade crochet flower bouquets that never wilt — roses, tulips, sunflowers and mixed forever-flower bouquets, " +
      "crocheted stitch by stitch by Viku. A lasting gift for birthdays, anniversaries, Valentine's Day, Mother's Day " +
      "or a thank-you, and a sweet desk piece that stays fresh forever.",
  },
  "gifts-hampers": {
    title: "Crochet Gift Hampers & Gift Combos — Handmade Gifts",
    h1: "Crochet Gift Hampers & Combos",
    intro:
      "Ready-made crochet gift hampers and combos, gift-wrapped for free. Birthday hampers, sunflower hampers and " +
      "little combos of handmade crochet pieces — a thoughtful handmade gift for her, for friends, for teachers or " +
      "for any celebration.",
  },
  "charms-phone-cases": {
    title: "Crochet Phone Cases (Mobile Covers), Bag Charms & Keyrings",
    h1: "Crochet Phone Cases, Bag Charms & Keyrings",
    intro:
      "Handmade crochet phone cases and mobile covers with bows, cherries and sunflowers, plus crochet bag charms, " +
      "phone charms, keyrings and earbuds cases. Cute, lightweight and gift-ready — tell us your phone model or colour " +
      "and we'll make it to order.",
  },
  "bags-pouches": {
    title: "Crochet Bags, Totes & Pouches — Handmade",
    h1: "Crochet Bags & Pouches",
    intro:
      "Handmade crochet bags — rose bags, phone sling bags, popcorn-stitch totes — and drawstring pouches, zipper " +
      "pouches, card wallets and spectacle cases. Practical everyday pieces that also make a lovely gift.",
  },
  "earrings-jewellery": {
    title: "Crochet Earrings, Rings & Bracelets — Handmade Jewellery",
    h1: "Crochet Earrings & Jewellery",
    intro:
      "Lightweight handmade crochet earrings, micro-crochet rings, bracelets and chokers — sakura, sunflower, pearl " +
      "and blossom designs. Comfortable to wear all day and an easy, affordable gift.",
  },
  "hair-accessories": {
    title: "Crochet Hair Accessories — Scrunchies, Clips & Headbands",
    h1: "Crochet Hair Accessories",
    intro:
      "Handmade crochet scrunchies, hair clips, headbands, bandanas and hair ties — tulip, sunflower, sakura and bow " +
      "designs that are gentle on hair and pretty enough to gift.",
  },
  "winter-wear": {
    title: "Crochet Winter Wear — Beanies, Mufflers, Shawls & Wrist Warmers",
    h1: "Crochet Winter Wear",
    intro:
      "Cosy handmade crochet beanies, cat-ear fur beanies, caps, mufflers, shawls and wrist warmers. Warm, soft and " +
      "made to order in your favourite colours — a warm winter gift.",
  },
  coasters: {
    title: "Crochet Coasters — Fruit, Flower & Bouquet Coasters",
    h1: "Crochet Coasters",
    intro:
      "Handmade crochet coasters for your chai and coffee — apple, lemon, strawberry, sunflower and more, plus " +
      "bouquet coasters and coaster sets. A cheerful housewarming or desk gift.",
  },
  "decor-desk": {
    title: "Crochet Decor & Desk Buddies — Showpieces, Car Hangings, Bookmarks",
    h1: "Crochet Decor & Desk Buddies",
    intro:
      "Handmade crochet décor: desk buddies, wind chimes, bookmarks, car hangings and devotional showpieces like " +
      "Baby Krishna and Hanuman Ji. Small handmade pieces that brighten a desk, car or home — and make a meaningful gift.",
  },
  tops: {
    title: "Crochet Tops — Handmade Crochet Clothing",
    h1: "Crochet Tops",
    intro: "Handmade crochet tops, crocheted to order in soft yarn — a statement piece for summer and festive days.",
  },
};

// The noun Google should see after "Handmade Crochet …" for each category.
const CATEGORY_NOUN = {
  "flowers-bouquets": "Flower Gift",
  "gifts-hampers": "Gift Hamper",
  "charms-phone-cases": "Accessory",
  "bags-pouches": "Bag",
  "earrings-jewellery": "Jewellery",
  "hair-accessories": "Hair Accessory",
  "winter-wear": "Winter Wear",
  coasters: "Coaster",
  "decor-desk": "Décor",
  tops: "Top",
};

/** Browser-tab / Google title for a product, e.g. "Rose Bag — Handmade Crochet Bag | Viku's Little Loops". */
export function productTitle(product) {
  const slug = product?.category?.slug;
  const name = product?.name || "";
  const crochet = /crochet/i.test(name) ? "Handmade" : "Handmade Crochet";
  const noun = CATEGORY_NOUN[slug] || "Gift";
  return `${name} — ${crochet} ${noun} | ${SITE_NAME}`;
}

/** Meta description for a product: its own words, then price/delivery facts. Max ~160 chars. */
export function productDescription(product, price) {
  const base = (product?.short_description || product?.long_description || `${product?.name} — handmade crochet.`)
    .replace(/\s+/g, " ")
    .trim();
  const tail = ` Handmade to order in India${price ? `, from ₹${Math.round(price)}` : ""}. Free gift wrapping.`;
  const room = 158 - tail.length;
  const head = base.length > room ? base.slice(0, room - 1).replace(/[ ,.;:—-]+\S*$/, "") + "…" : base;
  return head + tail;
}

export function categoryPath(slug) {
  return `/category/${slug}`;
}

// Questions buyers (and AI assistants) ask; shown on the Contact page.
// Answers state only what the shop actually offers.
export const FAQS = [
  [
    "Are your crochet products handmade?",
    "Yes. Every piece is crocheted by hand by Viku (Varnika Agarwal) in small batches, so each one is a little different.",
  ],
  [
    "How long does delivery take?",
    "Pieces are made to order and usually ship in 2–3 weeks. Custom orders take about 1–2 weeks to make — we'll always share a timeline before starting.",
  ],
  [
    "How much is delivery?",
    "Delivery is free on orders of ₹499 or more; below that a flat ₹99 delivery charge applies.",
  ],
  [
    "Do you gift wrap?",
    "Yes — gift wrapping is free on every order, so crochet bouquets, hampers and accessories arrive ready to gift.",
  ],
  [
    "Can I choose a colour or order something custom?",
    "Absolutely. Mention your colour at checkout, use the Custom Order page, or message us on Instagram (@vikuslittleloops).",
  ],
  [
    "Do you make crochet phone cases for any phone model?",
    "Yes — crochet phone cases (mobile covers) are made to order. Tell us your phone model when you order.",
  ],
  [
    "How do I care for crochet items?",
    "Hand wash gently in cold water and dry flat. Do not wring or tumble dry.",
  ],
  [
    "How can I pay?",
    "Pay securely online at checkout with UPI, cards, net banking or wallets via Razorpay.",
  ],
];
