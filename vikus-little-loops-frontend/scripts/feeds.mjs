// Files for machines, written by scripts/prerender.mjs at build time:
// sitemap.xml, the product feed, and llms.txt for AI assistants.
import { createHash } from "node:crypto";
import { esc, money, plain, plainFaqs, priceText } from "../src/lib/blocks.js";
import { choicesOf, priceNote, pricesOf } from "../src/lib/choices.js";
import { gallery, photo } from "../src/lib/format.js";
import { COURIER_DAYS, DELIVERY_CHARGE, FREE_DELIVERY_FROM, aboutWords, ownAbout } from "../src/lib/productInfo.js";
import { PRODUCT_COPY } from "../src/content/products.js";
import { COLLECTIONS } from "../src/content/collections.js";
import { GUIDE_CONTENT } from "../src/content/guides.js";
import {
  CATEGORY_SEO, EMAIL, GUIDES, HOME_DESCRIPTION, INSTAGRAM_URL, MAKER, SITE_NAME, SITE_URL, WHATSAPP_URL,
  categoryPath, crochetName, giftPath, guidePath,
} from "../src/lib/seoContent.js";

const abs = (u) => (u.startsWith("http") ? u : SITE_URL + u);

/** What Google calls the things a shopper can choose: { color: "Pink", size: "Small" }. */
export function googlePicks(lists, picks) {
  const found = {};
  lists.forEach(({ name }, at) => {
    const key = /colou?r/i.test(name) ? "color" : /size|flower|number|pack|count/i.test(name) ? "size" : /material|yarn/i.test(name) ? "material" : "pattern";
    found[key] = found[key] ? `${found[key]}, ${picks[at]}` : picks[at];
  });
  return found;
}

/**
 * The sitemap. Google trusts "last changed" dates only when they are true, so each
 * page's content is fingerprinted (the comment after its address) and compared with
 * the sitemap that is live now: the date moves only when the content did.
 * .github/scripts/make_sitemap.py reads "built" to tell Bing about changed pages.
 */
export async function sitemapXml(pages) {
  const now = `${new Date().toISOString().slice(0, 19)}Z`;
  const live = new Map();
  try {
    const xml = await (await fetch(`${SITE_URL}/sitemap.xml`, { signal: AbortSignal.timeout(20_000) })).text();
    for (const [, loc, date, print] of xml.matchAll(/<loc>([^<]+)<\/loc><!-- [\w:-]+ (\S+) (\w+) -->/g)) live.set(loc, { date, print });
  } catch (e) {
    console.warn(`sitemap: couldn't read the live one (${e.message}); all dates are set to now`);
  }
  const urls = pages.map((pg) => {
    const loc = SITE_URL + pg.path;
    const print = createHash("sha256").update([pg.title, pg.description, pg.body, JSON.stringify(pg.jsonld)].join("\n")).digest("hex").slice(0, 12);
    const old = live.get(loc);
    const date = old?.print === print ? old.date : now;
    const images = (pg.images || []).slice(0, 5).map((u) => `<image:image><image:loc>${esc(abs(u))}</image:loc></image:image>`).join("");
    return `  <url><loc>${esc(loc)}</loc><!-- changed: ${date} ${print} --><lastmod>${date}</lastmod><priority>${pg.priority}</priority>${images}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- built:${now} -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`;
}

/**
 * Product feed in Google's format, also accepted by Pinterest, Instagram and
 * Facebook shops. Pieces without a photo are left out (every platform asks for one).
 */
export function googleFeed(products) {
  const tag = (name, value) => (value === null || value === undefined || value === "" ? "" : `<g:${name}>${esc(value)}</g:${name}>`);
  const items = products.flatMap((p) => {
    const photos = gallery({ images: p.images });
    const { lists, combos } = choicesOf(p);
    const link = `${SITE_URL}/product/${p.slug}`;
    const name = crochetName(p.name);
    const text = [p.short_description, ownAbout(p) ? aboutWords(p, products) : plain(PRODUCT_COPY[p.slug] || "", products), "Handmade to order in India, ships in 2–3 weeks. Free gift wrapping."].filter(Boolean).join(" ").replace(/\s+/g, " ");
    const seo = CATEGORY_SEO[p.category?.slug];
    return (combos.length ? combos : [null]).map((v) => {
      const image = photo(v?.image_url, 800) || photos[0];
      if (!image) return "";
      const price = v ? v.price : pricesOf(p)[0];
      return `<item>${[
        tag("id", (v ? `${p.id}-${v.id}` : String(p.id))),
        v ? tag("item_group_id", String(p.id)) : "",
        tag("title", (v ? `${name}, ${v.variant_name}` : name).slice(0, 150)),
        tag("description", text.slice(0, 4900)),
        tag("link", v ? `${link}?option=${v.id}` : link),
        tag("image_link", abs(image)),
        ...photos.filter((u) => u !== image).slice(0, 9).map((u) => tag("additional_image_link", abs(u))),
        tag("availability", (p.stock ?? 0) > 0 ? "in_stock" : "out_of_stock"),
        tag("price", `${price.toFixed(2)} INR`),
        tag("condition", "new"),
        tag("brand", SITE_NAME),
        tag("identifier_exists", "no"), // handmade, so there is no barcode
        tag("product_type", `Handmade Crochet > ${seo?.h1 || p.category?.name || "Gifts"}`),
        ...(v ? Object.entries(googlePicks(lists, v.picks)).map(([key, value]) => tag(key, value)) : []),
        `<g:shipping><g:country>IN</g:country><g:price>${(price >= FREE_DELIVERY_FROM ? 0 : DELIVERY_CHARGE).toFixed(2)} INR</g:price>${tag("min_transit_time", COURIER_DAYS[0])}${tag("max_transit_time", COURIER_DAYS[1])}</g:shipping>`,
        tag("min_handling_time", 10), // business days: 2–3 weeks
        tag("max_handling_time", 15),
      ].join("")}</item>`;
    });
  }).filter(Boolean);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${esc(SITE_NAME)}</title><link>${SITE_URL}/</link><description>${esc(HOME_DESCRIPTION)}</description>\n${items.join("\n")}\n</channel></rss>\n`;
}

/** A plain-text summary of the whole shop for AI assistants (llmstxt.org). */
export function llmsTxt({ categories, inCategory, products, faqs }) {
  const link = (name, path, note) => `- [${name}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
  const lines = [
    `# ${SITE_NAME}`, "",
    `> ${HOME_DESCRIPTION}`, "",
    `${SITE_NAME} is an Indian online shop for handmade crochet. ${MAKER} ("Viku") crochets every piece by hand.`, "",
    "## Quick facts", "",
    `- What it sells: ${products.length} handmade crochet pieces, from ${money(Math.min(...products.flatMap(pricesOf)))} to ${money(Math.max(...products.flatMap(pricesOf)))}`,
    "- Made to order: pieces usually ship in 2–3 weeks; custom orders take about 1–2 weeks to make",
    `- Delivery: India, by courier; free from ${money(FREE_DELIVERY_FROM)}, otherwise ${money(DELIVERY_CHARGE)}; the courier takes about 4–6 days after a piece ships`,
    "- Returns: a damaged, faulty or wrong piece is made again for free (or refunded if that isn't possible) when reported within 7 days of delivery; no change-of-mind returns; orders can be cancelled for a full refund until making starts",
    "- Gift wrapping: free on every order",
    "- Payment: UPI, cards, net banking and wallets through Razorpay; no cash on delivery; no account needed",
    `- Contact: ${EMAIL}, WhatsApp ${WHATSAPP_URL}, Instagram ${INSTAGRAM_URL}`, "",
    "## Main pages", "",
    link("Shop all handmade crochet", "/shop"),
    link("Gift ideas by occasion, person and budget", "/collections"),
    link("Custom crochet orders", "/custom-order"),
    link("Crochet guides", "/guides"),
    link("Contact and FAQ", "/contact"),
    link("Return policy: returns, refunds, cancelling, delivery times", "/return-policy"),
    link("About the maker", "/about"), "",
    "## Gift ideas", "",
    ...COLLECTIONS.map((c) => link(c.h1, giftPath(c.slug), c.intro)), "",
    "## Crochet guides", "",
    ...GUIDES.map(({ slug }) => link(GUIDE_CONTENT[slug].h1, guidePath(slug), plain(GUIDE_CONTENT[slug].blocks.find(([t]) => t === "short")[1], products))), "",
  ];
  for (const c of categories) {
    const seo = CATEGORY_SEO[c.slug] || {};
    lines.push(`## ${seo.h1 || c.name}`, "", `[${seo.h1 || c.name}](${SITE_URL}${categoryPath(c.slug)})${seo.intro ? `: ${seo.intro}` : ""}`, "");
    for (const p of inCategory(c)) {
      const choices = choicesOf(p);
      const said = choices.lists.map((list, at) => `${list.name}: ${list.values.map((v) => `${v.name} ${priceNote(choices, at, v)}`.trim()).join(", ")}`);
      const options = said.length ? ` (${said.join("; ")})` : "";
      lines.push(link(crochetName(p.name), `/product/${p.slug}`, `${priceText(p)}${options}. ${(p.short_description || "").replace(/\s+/g, " ").trim()}`.trim()));
    }
    lines.push("");
  }
  const guideFaqs = GUIDES.flatMap(({ slug }) => plainFaqs(GUIDE_CONTENT[slug].faqs, products));
  lines.push("## Questions and answers", "", ...[...faqs, ...guideFaqs].flatMap(([q, a]) => [`### ${q}`, "", a, ""]));
  return lines.join("\n");
}
