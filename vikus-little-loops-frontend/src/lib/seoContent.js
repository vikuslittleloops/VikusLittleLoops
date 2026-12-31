// Search wording and links shared by the live site (React) and the build-time
// page generator (scripts/prerender.mjs), so what Google and AI assistants read
// in the HTML is exactly what shoppers see. Plain JS on purpose: no imports.
// Every page downloads this file, so long texts live in src/content/ instead.

export const SITE_NAME = "Viku's Little Loops";
export const SITE_URL = "https://vikuslittleloops.com";
export const INSTAGRAM_URL = "https://www.instagram.com/vikuslittleloops/";
export const WHATSAPP_URL = "https://wa.me/918979011405";
export const EMAIL = "hello@vikuslittleloops.com";
export const MAKER = "Varnika Agarwal";

export const HOME_TITLE = "Crochet Gifts, Flowers, Bags & Keychains — Handmade in India | Viku's Little Loops";
export const HOME_DESCRIPTION =
  "Shop handmade crochet online in India: flower bouquets that never wilt, bags, keychains, phone covers, earrings and gift hampers. Made to order with free gift wrapping.";

export const SHOP_TITLE = "Shop Handmade Crochet Online — Bouquets, Bags, Phone Covers | Viku's Little Loops";
export const SHOP_DESCRIPTION =
  "Browse every handmade crochet piece: flower bouquets, bags, keychains, mobile covers, earrings, scrunchies, caps, coasters and gift hampers. Free delivery in India from ₹499.";
export const SHOP_INTRO =
  "Handmade crochet, made to order in your colours: bouquets, bags, keychains, phone covers, jewellery, winter wear and gift hampers.";

export const CUSTOM_TITLE = "Custom Crochet Orders — Personalised Handmade Gifts";
export const CUSTOM_DESCRIPTION =
  "Order a custom crochet gift: choose the colours, design and size for a bouquet, phone cover, bag, amigurumi doll or hamper. Handmade to order in India.";
export const ABOUT_TITLE = `About the Maker — Handmade Crochet by ${MAKER}`;
export const ABOUT_DESCRIPTION =
  `Meet ${MAKER}, the maker behind ${SITE_NAME}: handmade crochet gifts and accessories, crocheted by hand in small batches in India.`;

// One entry per category slug. `title` is for the browser tab / Google result,
// `h1` is the page heading, `intro` is the visible paragraph above the products.
// The longer buying guide below the products is in src/content/categories.js.
export const CATEGORY_SEO = {
  "flowers-bouquets": {
    title: "Crochet Flowers & Bouquets Online — Roses, Tulips, Sunflowers",
    h1: "Crochet Flowers & Bouquets",
    intro: "Handmade crochet roses, tulips, sunflowers and bouquets that never wilt. Made to order in your colours and wrapped free for birthdays, Valentine's Day or a desk that needs cheering up.",
  },
  "gifts-hampers": {
    title: "Crochet Gift Hampers & Combos — Handmade Birthday Hampers",
    h1: "Crochet Gift Hampers & Combos",
    intro: "Ready-to-gift crochet hampers with flowers, charms and jewellery inside. Handmade to order, wrapped free and easy to personalise for a birthday, a friend or someone you love.",
  },
  "phone-cases": {
    title: "Crochet Phone Covers — Handmade Mobile Cases, Your Model",
    h1: "Crochet Phone Cases",
    intro: "Crochet mobile covers with bows and sunflowers, made for your exact phone, plus an earbuds case and a cable organiser. Handmade to order in the colours you like.",
  },
  "keyrings-charms": {
    title: "Crochet Keychains, Bag Charms & Phone Charms — Handmade",
    h1: "Crochet Keyrings & Charms",
    intro: "Crochet keyrings, bag charms and phone charms: octopus, cactus, tulips, bows, sunflowers and musical notes. Small handmade gifts, made to order in the colours you like.",
  },
  "bags-pouches": {
    title: "Crochet Bags Online — Handmade Totes, Sling Bags & Pouches",
    h1: "Crochet Bags & Pouches",
    intro: "Handmade crochet bags for every day: rose bags, phone sling bags and a popcorn stitch tote, plus pouches, a card wallet and specs cases. Made to order in your colours.",
  },
  "earrings-jewellery": {
    title: "Crochet Earrings & Jewellery — Rings, Bracelets & Chokers",
    h1: "Crochet Earrings & Jewellery",
    intro: "Lightweight crochet earrings, rings, bracelets and chokers in cherry blossom, sunflower and pearl designs. Handmade to order, and kind to your ears and your budget.",
  },
  "hair-accessories": {
    title: "Crochet Hair Accessories — Scrunchies, Headbands & Clips",
    h1: "Crochet Hair Accessories",
    intro: "Handmade crochet scrunchies, headbands, bandanas and hair clips with tulips, sunflowers, bows and cherry blossoms. Soft on hair and easy to gift.",
  },
  "winter-wear": {
    title: "Crochet Caps, Beanies, Mufflers & Shawls — Winter Wear",
    h1: "Crochet Winter Wear",
    intro: "Cosy crochet caps, beanies, mufflers, shawls and wrist warmers, handmade to order in your colour. Warm, soft and a lovely winter gift.",
  },
  coasters: {
    title: "Crochet Coasters Online — Fruit, Flower & Bouquet Coasters",
    h1: "Crochet Coasters",
    intro: "Handmade crochet coasters for your chai and coffee: fruits, flowers, teddy bears and bouquets that turn into coasters. Pick one design or mix a set.",
  },
  "decor-desk": {
    title: "Crochet Decor & Dolls — Krishna, Hanuman Ji, Desk Buddies",
    h1: "Crochet Decor & Desk Buddies",
    intro: "Handmade crochet décor: baby Krishna, Hanuman ji for your shelf or car, desk buddies, a butterfly wind chime and a peacock-feather bookmark.",
  },
  tops: {
    title: "Crochet Tops — Handmade Lace Top, Made to Measure",
    h1: "Crochet Tops",
    intro: "A handmade crochet lace top, made to your measurements in cotton for summer or warmer yarn for winter, in vanilla or any colour you like.",
  },
};

export function categoryPath(slug) {
  return `/category/${slug}`;
}

// The gift pages (/collections/<slug>) and guides (/guides/<slug>), as they
// appear in tiles and in the footer. `cover` is the piece whose photo is shown.
// Their content is in src/content/collections.js and src/content/guides.js.
export const GIFTS = [
  { slug: "valentines-day-gifts", name: "Valentine's Day", label: "Valentine's Day gifts", note: "Roses, tulips and bouquets", cover: "two-tulip-bouquet" },
  { slug: "birthday-gifts", name: "Birthday", label: "Birthday gifts", note: "Hampers, flowers, small treats", cover: "sunflower-hamper" },
  { slug: "gifts-for-her", name: "Gifts for her", label: "Gifts for her", note: "Girlfriend, sister, mum, friend", cover: "cherry-blossom-earrings" },
  { slug: "gifts-for-him", name: "Gifts for him", label: "Gifts for him", note: "Boyfriend, husband, brother, dad", cover: "crochet-beanie" },
  { slug: "gifts-under-500", name: "Under ₹500", label: "Gifts under ₹500", note: "Sorted by budget", cover: "tulip-pot" },
  { slug: "crochet-keychains", name: "Keychains & charms", label: "Crochet keychains", note: "Octopus, cactus, bows and more", cover: "octopus-charm" },
  { slug: "crochet-sunflowers", name: "Sunflowers", label: "Crochet sunflowers", note: "Pots, jewellery, hampers", cover: "sunflower-pot" },
  { slug: "crochet-tulips", name: "Tulips", label: "Crochet tulips", note: "Bouquets, pots and keychains", cover: "forever-tulip" },
];
export const GUIDES = [
  { slug: "what-is-crochet", name: "What is crochet?", note: "Meaning, crochet vs knitting, how to start", cover: "sakura-headband-choker" },
  { slug: "crochet-price-in-india", name: "What crochet costs in India", note: "Real prices and what decides them", cover: "rose-bag" },
  { slug: "crochet-flowers-vs-real-flowers", name: "Crochet or real flowers?", note: "Cost, care and which to gift", cover: "two-tulip-bouquet" },
  { slug: "how-to-wash-crochet", name: "How to wash crochet", note: "Caps, bags, coasters and toys", cover: "crochet-coaster" },
  { slug: "what-is-amigurumi", name: "What is amigurumi?", note: "The art behind crochet dolls", cover: "baby-krishna" },
];
export const giftPath = (slug) => `/collections/${slug}`;
export const guidePath = (slug) => `/guides/${slug}`;

export const NAV_LINKS = [["/shop", "Shop"], ["/collections", "Gift Ideas"], ["/about", "Our Story"], ["/custom-order", "Custom"], ["/contact", "Contact"]];

/** Footer columns: [heading, [[label, address], ...]]. */
export const footerColumns = (categories) => [
  ["Shop", categories?.length ? categories.map((c) => [c.name, categoryPath(c.slug)]) : [["All Creations", "/shop"]]],
  ["Gift ideas", GIFTS.map((g) => [g.label, giftPath(g.slug)])],
  ["Help & guides", [["Custom orders", "/custom-order"], ["Delivery & FAQ", "/contact"], ["Return policy", "/return-policy"], ...GUIDES.map((g) => [g.name, guidePath(g.slug)]), ["Our story", "/about"], ["Privacy", "/privacy"]]],
];

/** "Rose Bag" -> "Crochet Rose Bag": the name with the word people search for. */
export const crochetName = (text = "") => {
  const name = text.replace(/\s+/g, " ").replace(/^combo\s*[-–:]\s*(.+)$/i, "$1 Combo"); // "Combo- Muffler & Beanie"
  return /crochet/i.test(name) ? name.replace(/^the\s+/i, "") : `Crochet ${name.replace(/^(the|handmade)\s+/i, "")}`;
};

// What else shoppers call a piece, added to its title when the name lacks it.
const ALSO_CALLED = [
  [/key ?ring/i, "Keychain"], [/phone case/i, "Mobile Cover"], [/muffler/i, "Scarf"],
  [/specs/i, "Spectacle Case"], [/drawstring pouch/i, "Potli Bag"], [/ring bracelet/i, "Haath Phool"],
  [/morpankh/i, "Peacock Feather"], [/krishna|hanuman/i, "Amigurumi"], [/stitch tote/i, "Tote Bag"],
  [/wind chime/i, "Wall Hanging"],
];

/** Browser-tab / Google title, e.g. "Crochet Tulip Keyring (Keychain) — Handmade in India | Viku's Little Loops". */
export function productTitle(product) {
  const name = product?.name || "";
  const also = ALSO_CALLED.find(([re]) => re.test(name))?.[1];
  const words = `${crochetName(name)}${also && !name.includes(also) ? ` (${also})` : ""}`;
  return `${words}${words.length <= 45 ? " — Handmade in India" : ""} | ${SITE_NAME}`; // Google shows about 65 letters
}

/** Meta description for a product: its own words, then price/delivery facts. Max ~160 chars. */
export function productDescription(product, price) {
  const long = (product?.long_description || "").replace(/^##+\s*/gm, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); // without headings and links
  const base = (product?.short_description || long || `${crochetName(product?.name)}, handmade.`)
    .replace(/\s+/g, " ")
    .trim();
  const tail = ` Handmade to order in India${price ? `, from ₹${Math.round(price).toLocaleString("en-IN")}` : ""}. Free gift wrapping.`;
  const more = " Choose your colours. Ships in 2–3 weeks.";
  const room = 158 - tail.length;
  const head = base.length > room ? base.slice(0, room - 1).replace(/[ ,.;:—-]+\S*$/, "") + "…" : base;
  return head + tail + (head.length + tail.length + more.length <= 160 ? more : "");
}

/** Gift pages worth linking from a product page: [[label, address], ...]. */
export function giftLinksFor(product, price) {
  const name = product?.name || "";
  const on = (slug) => { const g = GIFTS.find((x) => x.slug === slug); return [g.label, giftPath(slug)]; };
  return [
    /key ?ring|charm/i.test(name) && on("crochet-keychains"),
    /sunflower/i.test(name) && on("crochet-sunflowers"),
    /tulip/i.test(name) && on("crochet-tulips"),
    price <= 500 && on("gifts-under-500"),
  ].filter(Boolean);
}

/** Made for one phone or earbuds model, so we must know which. */
export const needsModel = (name = "") => (/phone case/i.test(name) ? "phone model" : /earbuds/i.test(name) ? "earbuds model" : null);

// The line nearly every piece carries in the admin panel. Product pages say all of
// it in their list of facts already, and the same sentence on 90 pages makes them
// look like copies to Google, so it isn't shown a second time.
const STOCK_LINE = /Handmade to order by Viku( in small batches)? — (every piece is a little different|tell us your phone model at checkout)\. Want a different colour\? Mention it at checkout or DM us on Instagram\./g;

/** Splits a product's long text into its own words and its Instagram link. */
export function productText(product) {
  const short = (product?.short_description || "").trim();
  let text = (product?.long_description || "").trim();
  const instagram = text.match(/https:\/\/www\.instagram\.com\/[^\s)]+/)?.[0] || null;
  text = text.replace(/\s*See it on Instagram:\s*https:\/\/www\.instagram\.com\/\S+/i, "").replace(STOCK_LINE, "").trim();
  if (short && text.startsWith(short)) text = text.slice(short.length).trim();
  return { paragraphs: text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), instagram };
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
    "Pieces are made to order and usually ship in 2–3 weeks. The courier then takes about 4–6 days. Custom orders take about 1–2 weeks to make, and we'll always share a timeline before starting.",
  ],
  [
    "How much is delivery?",
    "Delivery is free on orders of ₹499 or more. Below that, a flat ₹99 delivery charge applies.",
  ],
  [
    "Can I return or cancel an order?",
    "If a piece arrives damaged, faulty or wrong, tell us within 7 days and we'll make you a new one for free, or refund you if we can't. You can cancel for a full refund until we start making your piece. Change-of-mind returns aren't possible, because each piece is made just for you.",
  ],
  [
    "Do you gift wrap?",
    "Yes. Gift wrapping is free on every order, so crochet bouquets, hampers and accessories arrive ready to gift.",
  ],
  [
    "Can I choose a colour or order something custom?",
    "Absolutely. Mention your colour at checkout, use the Custom Order page, or message us on Instagram (@vikuslittleloops).",
  ],
  [
    "Do I need an account to order?",
    "No. You can check out as a guest with your name, email, phone number and address. An account only helps if you want to see your past orders.",
  ],
  [
    "Do you make crochet phone cases for any phone model?",
    "Yes. Crochet phone cases (mobile covers) are made to order. Tell us your phone model when you order.",
  ],
  [
    "How do I care for crochet items?",
    "Hand wash gently in cold water and dry flat. Do not wring or tumble dry.",
  ],
  [
    "How can I pay? Is cash on delivery available?",
    "Pay securely online with UPI, cards, net banking or wallets via Razorpay. Cash on delivery isn't available, because each piece is made just for you.",
  ],
];
