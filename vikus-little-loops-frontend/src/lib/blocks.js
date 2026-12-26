// Turns the shop's written content (src/content/*) into HTML. The live site and
// the build-time pages (scripts/prerender.mjs) both use it, so shoppers, Google
// and AI assistants read exactly the same words.
//
// Content is a list of blocks, each [type, ...data]:
//   ["h2", text]   ["h3", text]   ["p", text]   ["short", text]
//   ["ul", [text, ...]]   ["ol", [text, ...]]
//   ["table", [heading, ...], [[cell, ...], ...]]
//   ["prices", [slug, ...]]   a price list, always up to date
//   ["pricesByCategory"]      lowest and highest price in each category
//   ["tiles", [slug, ...]]    small product photos
//   ["faq", [[question, answer], ...]]
//
// Inside text, [words](/link) and **bold** work, and {slug} becomes that piece's
// price today ({slug^} its dearest option). When a piece leaves the shop, the
// sentence, row or photo about it disappears by itself.
import { photo } from "./format.js";
import { CATEGORY_SEO, categoryPath } from "./seoContent.js";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const money = (n) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** Lowest and highest price a shopper can pay for a piece. */
export function priceRange(p) {
  const off = (n) => (p.discount_percent > 0 ? Math.round(n * (1 - p.discount_percent / 100)) : n);
  const options = (p.variants || []).filter((v) => v.variant_name);
  const all = (options.length ? options.map((v) => v.price_override ?? p.price) : [p.price]).map((n) => off(Number(n)));
  return [Math.min(...all), Math.max(...all)];
}

export const priceText = (p) => {
  const [low, high] = priceRange(p);
  return low === high ? money(low) : `${money(low)} to ${money(high)}`;
};

export const photoOf = (p) => (p?.images?.find((i) => i.is_primary) || p?.images?.[0])?.url || null;

const bySlug = (products) => new Map(products.map((p) => [p.slug, p]));

// Fills in {slug} prices. Returns "" when every sentence is about a missing piece.
function fill(text, map) {
  let missing = false;
  const swap = (s) => {
    for (const [, slug] of s.matchAll(/\(\/product\/([a-z0-9-]+)\)/g)) if (!map.has(slug)) missing = true;
    return s.replace(/\{([a-z0-9-]+)(\^?)\}/g, (_, slug, top) => {
      const p = map.get(slug);
      if (!p) missing = true;
      return p ? money(priceRange(p)[top ? 1 : 0]) : "";
    });
  };
  const whole = swap(text);
  if (!missing) return whole;
  return (text.match(/[^.!?]+(?:[.!?]+|$)\s*/g) || [])
    .map((sentence) => { missing = false; const done = swap(sentence); return missing ? "" : done; })
    .join("")
    .trim();
}

const LINK = "font-semibold text-blush-700 underline decoration-blush-300 underline-offset-4 hover:text-blush-600";
/** One line of text with [links](/shop) and **bold**. */
export const inline = (text) =>
  esc(text)
    .replace(/\[([^\]]+)\]\((\/[^)\s]*|#[^)\s]*|https:\/\/[^)\s]+|mailto:[^)\s]+)\)/g, (_, words, href) =>
      `<a href="${href}" class="${LINK}"${href.startsWith("https") ? ' target="_blank" rel="noopener noreferrer"' : ""}>${words}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-ink">$1</strong>');

/** Breadcrumb and heading at the top of the gift pages and guides. trail: [[name, address], ...]. */
export const breadcrumb = (trail) =>
  `<nav aria-label="Breadcrumb" class="text-sm text-ink-soft">${trail.map(([name, path], i) =>
    i < trail.length - 1
      ? `<a href="${path}" class="hover:text-blush-600">${esc(name)}</a><span class="mx-1.5 text-warmgray" aria-hidden="true">/</span>`
      : `<span class="text-ink">${esc(name)}</span>`).join("")}</nav>`;
export const pageHeader = ({ trail, eyebrow, h1, intro, note }) =>
  `${breadcrumb(trail)}<header class="mb-8 mt-6 text-center sm:mb-12"><span class="text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep">${esc(eyebrow)}</span><h1 class="heading-display mt-3 text-balance text-[clamp(2rem,5vw,3.4rem)] leading-tight">${esc(h1)}</h1>${
    intro ? `<p class="mx-auto mt-4 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">${esc(intro)}</p>` : ""
  }${note ? `<p class="mt-4 text-sm text-warmgray">${esc(note)}</p>` : ""}</header>`;

/** The same text without links or bold, for structured data. */
export const plain = (text, products) =>
  fill(text, bySlug(products)).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "").trim();

/** Question-and-answer pairs with prices filled in, for structured data. */
export const plainFaqs = (faqs, products) =>
  (faqs || []).map(([q, a]) => [q, plain(a, products)]).filter(([, a]) => a);

/** Photo tiles that link somewhere: [{ href, title, note, image, emoji }]. */
export function linkTiles(tiles, cols = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4") {
  return `<div class="grid gap-3 sm:gap-5 ${cols}">${tiles.map((t) =>
    `<a href="${esc(t.href)}" class="group block overflow-hidden rounded-[24px] border-[3px] border-white bg-white shadow-[0_6px_0_0_#FFC9DC] ring-1 ring-blush-200 transition-transform duration-300 hover:-translate-y-1"><span class="relative block overflow-hidden rounded-[20px] bg-gradient-to-br from-blush-100 to-peach" style="aspect-ratio:4/5">${
      t.image
        ? `<img src="${esc(photo(t.image))}" alt="${esc(t.alt || t.title)}" loading="lazy" decoding="async" class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />`
        : `<span class="absolute inset-0 grid place-items-center text-5xl">${esc(t.emoji || "🧶")}</span>`
    }</span><span class="block px-3 pb-3 pt-2.5 sm:px-4"><span class="block font-display text-[0.92rem] font-medium leading-snug text-ink sm:text-lg">${esc(t.title)}</span>${
      t.note ? `<span class="mt-0.5 block font-serif text-[0.82rem] text-ink-soft sm:text-sm">${esc(t.note)}</span>` : ""
    }</span></a>`).join("")}</div>`;
}

const productTile = (p) => ({
  href: `/product/${p.slug}`, title: p.name, alt: `Handmade crochet ${p.name}`,
  note: priceRange(p)[0] === priceRange(p)[1] ? priceText(p) : `From ${money(priceRange(p)[0])}`,
  image: photoOf(p), emoji: p.category?.emoji,
});

const TEXT = "font-serif text-[1.05rem] leading-relaxed text-ink-soft sm:text-lg";
const table = (head, rows) =>
  `<div class="mt-6 overflow-x-auto rounded-[22px] border border-blush-200/60 bg-white/80"><table class="w-full text-left font-serif text-base"><thead><tr>${
    head.map((h) => `<th scope="col" class="px-4 py-3 font-display text-sm font-semibold text-ink sm:px-5">${inline(h)}</th>`).join("")
  }</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c) => `<td class="border-t border-blush-100 px-4 py-3 align-top text-ink-soft sm:px-5">${inline(c)}</td>`).join("")}</tr>`).join("")
  }</tbody></table></div>`;

const RENDER = {
  h2: (map, text) => `<h2 class="heading-display mt-14 text-[clamp(1.5rem,3.6vw,2.1rem)] leading-tight first:mt-0">${inline(text)}</h2>`,
  h3: (map, text) => `<h3 class="mt-8 font-display text-xl font-medium text-ink">${inline(text)}</h3>`,
  p: (map, text) => { const t = fill(text, map); return t && `<p class="mt-4 ${TEXT}">${inline(t)}</p>`; },
  short: (map, text) => { const t = fill(text, map); return t && `<p class="mt-4 rounded-[24px] border-2 border-white bg-blush-50 px-5 py-4 shadow-soft first:mt-0 ${TEXT}">${inline(t)}</p>`; },
  ul: (map, items) => list("ul", "list-disc marker:text-blush-400", items, map),
  ol: (map, items) => list("ol", "list-decimal marker:font-semibold marker:text-blush-500", items, map),
  table: (map, head, rows) => {
    const full = rows.map((r) => r.map((c) => fill(c, map))).filter((r, i) => r.every((c, j) => c || !rows[i][j]));
    return full.length ? table(head, full) : "";
  },
  prices: (map, slugs) => {
    const found = slugs.map((s) => map.get(s)).filter(Boolean);
    return found.length ? table(["Piece", "Price"], found.map((p) => [`[${p.name.replace(/[[\]]/g, "")}](/product/${p.slug})`, priceText(p)])) : "";
  },
  pricesByCategory: (map) => {
    const groups = new Map();
    for (const p of map.values()) if (p.category) groups.set(p.category.slug, [...(groups.get(p.category.slug) || []), p]);
    return table(["Type", "Price"], [...groups].map(([slug, items]) => {
      const low = Math.min(...items.map((p) => priceRange(p)[0]));
      const high = Math.max(...items.map((p) => priceRange(p)[1]));
      return [`[${CATEGORY_SEO[slug]?.h1 || items[0].category.name}](${categoryPath(slug)})`, low === high ? money(low) : `${money(low)} to ${money(high)}`];
    }));
  },
  tiles: (map, slugs) => {
    const found = slugs.map((s) => map.get(s)).filter(Boolean);
    return found.length ? `<div class="mt-6">${linkTiles(found.map(productTile), "grid-cols-2 sm:grid-cols-4")}</div>` : "";
  },
  faq: (map, faqs) => {
    const full = faqs.map(([q, a]) => [q, fill(a, map)]).filter(([, a]) => a);
    return `<div class="mt-6 space-y-3">${full.map(([q, a], i) =>
      `<details class="group rounded-[22px] border border-blush-200/50 bg-white/70 px-5 py-4"${i ? "" : " open"}><summary class="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden"><h3 class="font-display text-[1.02rem] font-medium leading-snug text-ink">${esc(q)}</h3><span aria-hidden="true" class="-mt-0.5 shrink-0 text-2xl leading-none text-blush-400 transition-transform group-open:rotate-45">+</span></summary><p class="mt-2.5 font-serif text-base leading-relaxed text-ink-soft">${inline(a)}</p></details>`).join("")}</div>`;
  },
};
function list(tag, style, items, map) {
  const full = items.map((t) => fill(t, map)).filter(Boolean);
  return full.length ? `<${tag} class="mt-4 space-y-2.5 pl-5 ${style} ${TEXT}">${full.map((t) => `<li>${inline(t)}</li>`).join("")}</${tag}>` : "";
}

export function blocksHtml(blocks, products) {
  const map = bySlug(products);
  return (blocks || []).map(([type, ...data]) => RENDER[type](map, ...data)).filter(Boolean).join("");
}
