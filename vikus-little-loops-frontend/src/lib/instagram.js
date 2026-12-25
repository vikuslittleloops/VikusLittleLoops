export const INSTAGRAM_HANDLE = "vikuslittleloops";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;
export const INSTAGRAM_DM_URL = `https://ig.me/m/${INSTAGRAM_HANDLE}`;

/**
 * Posts from @vikuslittleloops shown on the home page.
 * `slug` is the matching shop product (scripts/import_instagram.py creates them);
 * its photo is /ig/<slug>.jpg in frontend/public — a pastel tile shows until it's added.
 * `to` is where "Shop" leads when the piece has no page of its own.
 */
export const INSTAGRAM_POSTS = [
  { post: "p/DgU3OsMEoEa", title: "The Daisy Lace Top", slug: "daisy-lace-top", emoji: "🌼", tint: "#FFF1B8" },
  { post: "reel/Dge-9dEBg5G", title: "Fuzzy Shell Shawl", slug: "fuzzy-shell-shawl", emoji: "☁️", tint: "#EADFFF" },
  { post: "reel/Dgj8eKJh1Z1", title: "Cozy Cloud Stole", slug: "cozy-cloud-stole", to: "/category/winter-wear", emoji: "❄️", tint: "#DDF0FF" },
  { post: "reel/De2JsMsyIL0", title: "Midnight Sunflowers Phone Case", slug: "midnight-sunflowers-phone-case", emoji: "🌻", tint: "#FFE1EC" },
  { post: "reel/De_oy83xAGG", title: "Evil Eye Zipper Pouch", slug: "evil-eye-zipper-pouch", emoji: "🧿", tint: "#DDF0FF" },
  { post: "reel/DfuZuuTS12a", title: "Apple Coaster", slug: "apple-coaster", to: "/product/crochet-coaster", emoji: "🍎", tint: "#FFE1EC" },
  { post: "reel/DfJ8EAGy4fb", title: "Stethoscope Lippie Pouch Charm", slug: "stethoscope-lippie-pouch-charm", emoji: "💄", tint: "#FFF0F5" },
  { post: "reel/De6ZZQkRUh4", title: "Handmade Winter Muffler", slug: "handmade-winter-muffler", emoji: "🧣", tint: "#D9F2E6" },
];
