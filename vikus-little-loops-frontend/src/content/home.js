// What the home page shows, shared by React and scripts/prerender.mjs.
import { photoOf } from "../lib/blocks.js";
import { CATEGORY_SEO, GIFTS, GUIDES, categoryPath, giftPath, guidePath } from "../lib/seoContent.js";

/** The words in the first view: from Admin → Site Content when saved there, else these. */
export function heroText(homepage) {
  const h = homepage?.hero || {};
  const c = h.content || {};
  return {
    eyebrow: c.eyebrow || "Handmade Crochet Gifts · Made in India",
    title: h.title || "Crochet handcrafted with love.",
    accent: c.title_accent || "Delivered with Charm",
    subtitle: h.subtitle || "Flowers that never wilt, bags, keychains and gifts, crocheted by hand in India. Made to order in your colours and wrapped free.",
    primary: c.cta_primary || "Shop All Crochet",
    secondary: c.cta_secondary || "Find a Gift",
  };
}

// "Viku's picks": the first two here, then pieces marked Best Seller in the
// admin panel, then the rest of this list.
const PICKS = [
  "rose-bag", "octopus-charm", "forever-flowers-bouquet", "cherry-bow-phone-case", "sunflower-pot",
  "sakura-earrings", "crochet-coaster", "tulip-bagcharm", "handmade-winter-muffler", "sunflower-hamper",
];
export function homePicks(products, count = 8) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const picks = PICKS.map((s) => bySlug.get(s)).filter(Boolean);
  const list = [...picks.slice(0, 2), ...products.filter((p) => p.is_best_seller), ...picks.slice(2), ...products];
  return [...new Set(list)].filter((p) => p.stock !== 0 && photoOf(p)).slice(0, count);
}

// The photo on each category tile: the one uploaded in the admin panel, else a piece from that category.
const COVERS = {
  "flowers-bouquets": "two-tulip-bouquet", "gifts-hampers": "gift-combo", "charms-phone-cases": "cherry-bow-phone-case", "bagcharms-phone-charms": "octopus-charm",
  "bags-pouches": "rose-bag", "earrings-jewellery": "sakura-earrings", "hair-accessories": "two-color-scrunchie",
  "winter-wear": "crochet-cap", coasters: "fruit-coasters", "decor-desk": "baby-krishna", tops: "daisy-lace-top",
};
export function categoryTiles(categories, products) {
  return categories.map((c) => {
    const inside = products.filter((p) => (p.category?.id ?? p.category_id) === c.id && photoOf(p));
    if (!inside.length && !c.image_url) return null; // nothing to sell there yet
    const cover = inside.find((p) => p.slug === COVERS[c.slug]) || inside[0];
    return { href: categoryPath(c.slug), title: c.name, alt: CATEGORY_SEO[c.slug]?.h1 || c.name, image: c.image_url || photoOf(cover), emoji: c.emoji };
  }).filter(Boolean);
}

const tiles = (list, path, products, except) => list.filter((x) => x.slug !== except).map((x) => ({
  href: path(x.slug), title: x.name, note: x.note, alt: x.label || x.name,
  image: photoOf(products.find((p) => p.slug === x.cover)),
}));
export const giftTiles = (products, except) => tiles(GIFTS, giftPath, products, except);
export const guideTiles = (products, except) => tiles(GUIDES, guidePath, products, except);

export const HOME_BLOCKS = [
  ["h2", "Handmade crochet, one loop at a time"],
  ["p", "Viku's Little Loops is a small crochet shop in India. Varnika Agarwal, known as Viku, makes every piece by hand: [crochet flowers and bouquets](/category/flowers-bouquets), [bags](/category/bags-pouches), [keychains](/collections/crochet-keychains), [phone covers](/category/charms-phone-cases), [jewellery](/category/earrings-jewellery), [winter wear](/category/winter-wear) and [gift hampers](/category/gifts-hampers)."],
  ["p", "Nothing waits in a warehouse. You choose a piece and your colours, and we make it for you in two to three weeks. Gift wrapping is free on every order, and delivery is free from ₹499."],
];
export const HOME_FAQS = [
  ["What is crochet?", "Crochet is a way of making fabric from yarn with one hooked needle, pulling loop through loop. It is how these flowers, bags, caps and dolls are made. Read more in [what is crochet](/guides/what-is-crochet)."],
  ["Where can I buy handmade crochet online in India?", "Here, straight from the maker. Pick a piece in our [crochet shop](/shop), pay by UPI, card, net banking or wallet, and we deliver it across India by courier. You don't need an account."],
  ["How much does handmade crochet cost?", "Small pieces start at {mini-luffy-hat}. A wrapped crochet tulip is {forever-tulip}, a phone cover {cherry-bow-phone-case} and a rose bag from {rose-bag}. See [what crochet costs in India](/guides/crochet-price-in-india)."],
  ["How long will my order take?", "Pieces are made after you order and usually ship in 2–3 weeks. The courier then takes about 4–6 days. Need it for a date? Order three to four weeks ahead, or ask us on WhatsApp first."],
  ["Can I choose my own colours?", "Yes. Write them in the order notes at checkout. For a new design or size, send a [custom order request](/custom-order)."],
  ["What is a good crochet gift?", "Flowers for someone romantic, a keychain for a friend, a muffler for your father and a hamper when you can't decide. Our [gift ideas](/collections) are sorted by person, occasion and budget."],
];
