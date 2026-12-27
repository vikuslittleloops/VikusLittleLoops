// Runs after `vite build`. Fetches the live catalogue and writes a real HTML
// page for every public address (home, shop, categories, products, gift ideas,
// guides, ...), so search engines and AI assistants that don't run JavaScript
// still read the names, prices, texts and structured data. React replaces the
// page content as soon as it loads, so shoppers see the normal site.
//
// It also writes
//   /data/catalog.<hash>.json  saved copy of the shop, shown while the live API
//                              wakes up (src/lib/snapshot.js)
//   /sitemap.xml               every page, with the day its content last changed
//   /google-products.xml       product feed (scripts/feeds.mjs)
//   /llms.txt                  plain-text summary for AI assistants
//   /404.html and light pages for /cart, /login, ... (a loader, hidden from Google)
//
// Never fails the build: if the API can't be reached, the site ships as a
// plain single-page app, exactly as before.

import { createHash } from "node:crypto";
import { statSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ABOUT_DESCRIPTION, ABOUT_TITLE, CATEGORY_SEO, CUSTOM_DESCRIPTION, CUSTOM_TITLE, EMAIL, FAQS, GIFTS, GUIDES,
  HOME_DESCRIPTION, HOME_TITLE, INSTAGRAM_URL, MAKER, NAV_LINKS, SHOP_DESCRIPTION, SHOP_INTRO, SHOP_TITLE,
  SITE_NAME, SITE_URL, WHATSAPP_URL,
  categoryPath, crochetName, footerColumns, giftPath, guidePath, productDescription, productText, productTitle,
} from "../src/lib/seoContent.js";
import { blocksHtml, esc, linkTiles, money, pageHeader, photoOf, plain, plainFaqs } from "../src/lib/blocks.js";
import { gallery, img, photo, productView } from "../src/lib/format.js";
import { COURIER_DAYS, DELIVERY_CHARGE, FREE_DELIVERY_FROM, MAKING_DAYS, aboutHtml, factsHtml, moreLinksHtml, relatedPieces } from "../src/lib/productInfo.js";
import { CATEGORY_CONTENT } from "../src/content/categories.js";
import { COLLECTIONS, GIFT_HUB, collectionGroups } from "../src/content/collections.js";
import { GUIDE_CONTENT, GUIDE_HUB, guideDate } from "../src/content/guides.js";
import { HOME_BLOCKS, HOME_FAQS, categoryTiles, giftTiles, guideTiles, heroText, homePicks } from "../src/content/home.js";
import { ABOUT, CUSTOM, RETURNS, returnsNote } from "../src/content/pages.js";
import { PRODUCT_COPY } from "../src/content/products.js";
import { ADMIN_HEAD } from "../src/admin/theme.js";
import { googleFeed, llmsTxt, optionPrices, sitemapXml } from "./feeds.mjs";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const envApi = process.env.VITE_API_URL || "";
const API = envApi.startsWith("https://") ? envApi.replace(/\/+$/, "") : "https://vikus-little-loops-api.onrender.com/api";

// ---------------------------------------------------------------- helpers
const abs = (u) => (!u ? null : u.startsWith("http") ? u : SITE_URL + u);
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...obj }).replace(/</g, "\\u003c")}</script>`;

async function get(path, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(API + path, { signal: AbortSignal.timeout(90_000) });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      console.warn(`prerender: ${path} failed (${e.message}), try ${i}/${tries}`);
      if (i === tries) throw e;
      await new Promise((res) => setTimeout(res, 5000 * i));
    }
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

// ---------------------------------------------------------------- page code
// Links that fetch a page's own code together with the main code, instead of
// one after the other.
let manifest = {};
const PAGE_FILES = [
  [/^\/$/, "Home"], [/^\/(shop$|category\/)/, "Shop"], [/^\/product\//, "Product"], [/^\/collections/, "Collections"], [/^\/guides/, "Guides"],
  [/^\/contact$/, "Contact"], [/^\/about$/, "About"], [/^\/custom-order$/, "CustomOrder"], [/^\/return-policy$/, "ReturnPolicy"],
  [/^\/cart$/, "Cart"], [/^\/checkout$/, "Checkout"], [/^\/login$/, "Login"], [/^\/account$/, "Account"], [/^\/wishlist$/, "Wishlist"],
  [/^\/verify-email$/, "VerifyEmail"], [/^\/forgot-password$/, "ForgotPassword"], [/^\/reset-password$/, "ResetPassword"],
];
function pageCode(path) {
  const name = PAGE_FILES.find(([re]) => re.test(path))?.[1];
  const files = new Set();
  const visit = (key) => {
    const c = manifest[key];
    if (!c || c.isEntry || files.has(c.file)) return;
    files.add(c.file);
    (c.imports || []).forEach(visit);
  };
  if (name) visit(`src/pages/${name}.jsx`);
  return [...files].map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`);
}

// ---------------------------------------------------------------- page shell
// Cloudflare hides email addresses behind a link to a page of its own that answers
// "not found", which Google then reports as an error. These marks switch that off.
const showEmail = (html) => `<!--email_off-->${html}<!--/email_off-->`;

const withName = (title) => (title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`);

// The picture shown when someone shares a link. A small JPG where there is one,
// because not every chat app shows WebP or large files.
const sharePicture = (url) => {
  const jpg = url.replace(/^\/photos\/(.+)-(?:480|800)\.webp$/, "/ig/$1.jpg");
  return jpg !== url && statSync(join(DIST, jpg), { throwIfNoEntry: false })?.size < 300_000 ? jpg : url;
};

function render(template, { path, title, description, image = "/og-image.jpg", type = "website", jsonld = [], body, noindex = false, root, extraHead = "" }) {
  const url = SITE_URL + path;
  const name = withName(title);
  const picture = abs(sharePicture(image));
  const tag = 'data-prerender=""';
  const head = [
    `<title ${tag}>${esc(name)}</title>`,
    ...(noindex
      ? [`<meta ${tag} name="robots" content="noindex" />`]
      : [
          `<meta ${tag} name="description" content="${esc(description)}" />`,
          `<link ${tag} rel="canonical" href="${esc(url)}" />`,
          `<meta ${tag} property="og:site_name" content="${esc(SITE_NAME)}" />`,
          `<meta ${tag} property="og:title" content="${esc(name)}" />`,
          `<meta ${tag} property="og:description" content="${esc(description)}" />`,
          `<meta ${tag} property="og:type" content="${type}" />`,
          `<meta ${tag} property="og:url" content="${esc(url)}" />`,
          `<meta ${tag} property="og:locale" content="en_IN" />`,
          `<meta ${tag} property="og:image" content="${esc(picture)}" />`,
          `<meta ${tag} name="twitter:card" content="summary_large_image" />`,
          `<meta ${tag} name="twitter:title" content="${esc(name)}" />`,
          `<meta ${tag} name="twitter:description" content="${esc(description)}" />`,
          `<meta ${tag} name="twitter:image" content="${esc(picture)}" />`,
        ]),
    ...pageCode(path),
    ...jsonld.map(ld),
  ].join("\n    ");

  return template
    // Drop the template's own title/description (marked data-prerender in index.html).
    .replace(/<title\s+data-prerender[^>]*>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta\s+data-prerender[^>]*?name="description"[^>]*?\/>\s*/, "")
    .replace("</head>", () => `    ${head}${extraHead}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${root ?? shell(body)}</div>${path === "/404" ? ADMIN_IS_BLANK : ""}`);
}

async function write(path, html) {
  const file = path === "/" ? join(DIST, "index.html") : join(DIST, `${path.replace(/^\//, "")}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html, "utf8");
}

// ---------------------------------------------------------------- first view
// What shoppers see while the site's code loads. It uses the same classes as the
// React components (Navbar, Hero, Shop, ProductCard, Product), so nothing jumps
// when React takes over. If you restyle one of those, restyle it here too.
// tailwind.config.js reads this file for class names. Left out on purpose: the
// big blurred blobs, which take a basic phone about a second to draw, and the
// season line (src/lib/season.js), which would go stale in a saved page.
let homepage = null;
let allCategories = [];
const icon = (d) => `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="20" width="20" aria-hidden="true">${d}</svg>`;
const ICONS = {
  instagram: icon('<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>'),
  user: icon('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  heart: icon('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'),
  bag: icon('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  menu: icon('<path d="M3 12h18M3 6h18M3 18h18"/>'),
};
const PAGE = "container-lux pb-16 pt-28 sm:pb-28 sm:pt-36";
const EYEBROW = "text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep";
const BTN = "relative inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold tracking-wide";
const BTN_MD = "text-[0.98rem] px-8 py-3.5";
const PRIMARY = "bg-gradient-to-b from-blush-400 to-blush-500 text-white shadow-squish";
const GHOST = "bg-white text-blush-700 border-2 border-blush-200 shadow-[0_5px_0_0_#FFC9DC]";
const H2 = "heading-display mb-8 mt-16 text-center text-[clamp(1.6rem,4vw,2.4rem)]";
const LOADING = '<main class="grid min-h-screen place-items-center" aria-busy="true" aria-label="Loading"><span class="h-12 w-12 animate-spin rounded-full border-2 border-blush-300 border-t-blush-500"></span></main>';
// 404.html also answers addresses inside the admin panel, which has its own look.
const ADMIN_IS_BLANK = '<script>if(location.pathname.indexOf("/admin")===0)document.getElementById("root").innerHTML=""</script>';

function shell(body) {
  const logo = homepage?.branding?.content?.logo_url;
  const round = "h-11 w-11 items-center justify-center text-ink-soft";
  return `<nav class="fixed inset-x-0 top-0 z-50 py-4 lg:py-5" style="padding-top:max(env(safe-area-inset-top, 0px), 1rem)"><div class="container-lux flex items-center justify-between rounded-full">
<a href="/" class="mr-2 flex shrink-0 items-center gap-2.5 lg:gap-3"><img src="${esc(logo ? img(logo, 160) : "/logo-128.webp")}" alt="${esc(SITE_NAME)}" class="h-9 w-9 rounded-full object-cover shadow-soft ${logo ? "lg:h-10 lg:w-10" : "ring-2 ring-blush-200 lg:h-11 lg:w-11"}" /><span class="whitespace-nowrap font-display text-lg font-bold leading-tight text-blush-700 lg:text-2xl">Viku's <span class="font-cute text-[1.15em] font-bold text-blush-500">Little Loops</span></span></a>
<div class="hidden items-center gap-1 lg:flex">${NAV_LINKS.map(([to, label]) => `<a href="${to}" class="rounded-full px-4 py-2 font-display text-[0.98rem] font-medium text-ink-soft">${label}</a>`).join("")}</div>
<div class="flex items-center gap-2 sm:gap-4">${[["/shop", "Shop"], ["/collections", "Gifts"]].map(([to, label]) => `<a href="${to}" class="hidden text-[0.78rem] uppercase tracking-[0.08em] text-ink-soft min-[520px]:inline lg:hidden">${label}</a>`).join("")}<a href="${INSTAGRAM_URL}" aria-label="Instagram @vikuslittleloops" class="hidden ${round} sm:flex">${ICONS.instagram}</a><a href="/account" rel="nofollow" aria-label="Account" class="flex ${round}">${ICONS.user}</a><a href="/wishlist" rel="nofollow" aria-label="Wishlist" class="hidden ${round} sm:flex">${ICONS.heart}</a><a href="/cart" rel="nofollow" aria-label="Cart" class="flex ${round}">${ICONS.bag}</a><span class="flex h-11 w-11 items-center justify-center text-ink lg:hidden">${ICONS.menu}</span></div>
</div></nav><div data-page>${body || LOADING}</div>${body ? footer() : ""}`;
}

function footer() {
  return `<footer class="container-lux pb-12 pt-10"><div class="grid gap-10 sm:grid-cols-3">${footerColumns(allCategories).map(([title, links]) =>
    `<div><h2 class="font-display text-base font-medium">${esc(title)}</h2><ul class="mt-4 space-y-2.5">${links.map(([label, to]) => `<li><a href="${to}" class="text-sm text-ink-soft">${esc(label)}</a></li>`).join("")}</ul></div>`).join("")}</div>
<p class="mt-10 text-sm text-ink-soft">${esc(SITE_NAME)} · handmade crochet by ${esc(MAKER)}, India · <a href="${INSTAGRAM_URL}">Instagram</a> · <a href="${WHATSAPP_URL}">WhatsApp</a> · ${showEmail(`<a href="mailto:${EMAIL}">${EMAIL}</a>`)}</p></footer>`;
}

function hero() {
  const t = heroText(homepage);
  const slide = homepage?.hero_slideshow?.content?.photos?.[0];
  const words = (s) => s.split(" ").map((w, i, all) => `<span class="inline-block overflow-hidden px-[0.06em] pb-[0.08em] align-top">${esc(w)}${i < all.length - 1 ? "&#160;" : ""}</span>`).join("");
  return `<header class="relative grid place-items-center overflow-hidden px-4 pb-14 pt-24 text-center sm:px-6 sm:pt-32 sm:pb-20 lg:min-h-[min(100svh,900px)] lg:pt-28 lg:text-left">
<div class="container-lux lg:grid lg:items-center lg:gap-10 ${slide ? "lg:grid-cols-[1.3fr_1fr]" : "lg:text-center"}"><div>
<a href="${INSTAGRAM_URL}" aria-label="Say hi to Viku on Instagram" class="group relative mx-auto mb-5 flex w-fit items-end gap-3 ${slide ? "lg:mx-0" : ""}"><span class="relative block"><span class="absolute -inset-1.5 rounded-full bg-[conic-gradient(#F7709E,#FFD36E,#B9A2F2,#7CCBA6,#F7709E)] opacity-90"></span><img src="/mascot.webp" alt="Viku, the maker behind Viku's Little Loops" class="aspect-square rounded-full object-cover relative h-20 w-20 border-4 border-white bg-white sm:h-28 sm:w-28 lg:h-20 lg:w-20" /></span><span class="relative mb-6 -rotate-3 rounded-2xl rounded-bl-sm border-2 border-white bg-white px-4 py-2 text-left font-cute text-xl leading-tight text-blush-600 shadow-sticker">Hi, I'm Viku! ♡<span class="block font-sans text-xs font-semibold text-ink-soft">say hi @vikuslittleloops</span></span></a>
<span class="sticker mb-5 -rotate-2 max-sm:gap-1.5 max-sm:px-3 max-sm:text-[0.72rem] sm:mb-7 lg:mb-5" style="backdrop-filter:none"><span class="h-2 w-2 rounded-full bg-blush-400"></span>${esc(t.eyebrow)}<span aria-hidden="true">🧶</span></span>
<h1 class="heading-display text-balance text-[clamp(2.4rem,7.2vw,4.6rem)] font-bold leading-[1.05] lg:text-[clamp(2.9rem,4.3vw,3.75rem)]"><span>${words(t.title)}</span><br /><span class="squiggle font-cute text-[1.18em] font-bold text-blush-500 drop-shadow-[0_3px_0_#FFE1EC]">${words(t.accent)}</span></h1>
<p class="mx-auto mt-5 max-w-xl px-2 font-serif text-[1.05rem] text-ink-soft sm:mt-7 sm:px-0 lg:mt-5 sm:text-[1.3rem] sm:leading-relaxed ${slide ? "lg:mx-0" : ""}">${esc(t.subtitle)}</p>
<div class="mt-7 flex items-center justify-center gap-3 sm:mt-9 sm:gap-4 lg:mt-7 ${slide ? "lg:justify-start" : ""}"><a href="/shop" class="${BTN} ${BTN_MD} ${PRIMARY} whitespace-nowrap max-sm:flex-1 max-sm:px-3">${esc(t.primary)}</a><a href="/collections" class="${BTN} ${BTN_MD} ${GHOST} whitespace-nowrap max-sm:flex-1 max-sm:px-3">${esc(t.secondary)}</a></div>
</div>
${slide ? `<div class="relative mx-auto mt-12 w-full max-w-[250px] rotate-2 sm:max-w-[320px] lg:mt-0 lg:max-w-[360px]"><span class="absolute -left-5 -top-3 z-10 h-7 w-20 -rotate-[28deg] rounded-sm bg-blush-200/90 shadow-sm"></span><span class="absolute -right-5 -top-3 z-10 h-7 w-20 rotate-[28deg] rounded-sm bg-butter/90 shadow-sm"></span><div class="rounded-xl3 border-[6px] border-white bg-white shadow-[0_10px_0_0_#FFC9DC]"><div class="relative overflow-hidden aspect-[4/5] w-full rounded-[32px]"><img src="${esc(img(slide))}" alt="Handmade crochet by ${esc(SITE_NAME)}" class="absolute inset-0 h-full w-full object-cover" /></div></div></div>` : ""}
</div></header>`;
}

const sectionHeading = (kicker, title, subtitle) =>
  `<div class="mx-auto mb-9 max-w-2xl text-center sm:mb-14"><span class="sticker -rotate-2 text-[0.8rem]" style="backdrop-filter:none">✦ ${esc(kicker)} <span class="text-blush-400">♡</span></span><h2 class="heading-display mt-4 text-[clamp(2rem,4.4vw,3.2rem)] leading-tight">${esc(title)}</h2><p class="mt-4 font-serif text-lg font-medium text-ink-soft">${esc(subtitle)}</p></div>`;

function listHeader(eyebrow, h1, intro) {
  return `<header class="mb-6 text-center sm:mb-10"><span class="${EYEBROW}">${esc(eyebrow)}</span><h1 class="heading-display mt-3 text-[clamp(2rem,5vw,3.4rem)] leading-tight">${esc(h1)}</h1>${intro ? `<p class="mx-auto mt-3 max-w-2xl font-serif text-base leading-relaxed text-ink-soft sm:mt-4 sm:text-lg">${esc(intro)}</p>` : ""}</header>`;
}

function toolbar(categories, activeSlug) {
  const chip = (href, label, active) => `<a href="${href}"${active ? ' aria-current="page"' : ""} class="shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[0.78rem] tracking-wide ${active ? "bg-blush-500 text-white shadow-soft" : "border border-blush-300/50 bg-white/60 text-ink-soft"}">${esc(label)}</a>`;
  // The small script centres the active chip, as Shop.jsx does.
  return `<div class="mb-6 flex flex-col gap-3 sm:mb-10 sm:gap-4"><nav aria-label="Categories" class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">${chip("/shop", "All", !activeSlug)}${categories.map((c) => chip(categoryPath(c.slug), `${c.emoji || ""} ${c.name}`.trim(), c.slug === activeSlug)).join("")}</nav><script>(function(n){var a=n.querySelector("[aria-current]").getBoundingClientRect(),r=n.getBoundingClientRect();n.scrollLeft+=a.left-r.left-(r.width-a.width)/2})(document.currentScript.previousElementSibling)</script>
<div class="flex items-center gap-3" aria-hidden="true"><span class="flex flex-1 items-center rounded-full border border-blush-300/50 bg-white/70 px-4 py-2.5 text-sm text-warmgray">Search…</span><span class="rounded-full border border-blush-300/50 bg-white/70 px-3 py-2.5 text-sm sm:px-4">Featured</span></div></div>`;
}

const SHOP_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4";
const ROW_GRID = "grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-4";
function productCards(products, grid = SHOP_GRID) {
  const btn = "flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full text-[0.78rem] font-semibold sm:h-11 sm:text-sm";
  return `<ul class="${grid}">${products.map((raw) => {
    const p = productView(raw);
    const opts = (raw.variants || []).filter((v) => v.variant_name);
    const labels = [...new Set(opts.map((v) => v.color_label).filter(Boolean))];
    const out = p.stock === 0;
    const href = `/product/${esc(p.slug)}`;
    const sale = p.badge?.includes("%");
    return `<li class="h-full rounded-xl2 border-[3px] border-white bg-white shadow-[0_6px_0_0_#FFC9DC] ring-1 ring-blush-200"><div class="relative flex h-full flex-col overflow-hidden rounded-[24px] bg-ivory">
<a href="${href}" class="block"><div class="relative m-2 overflow-hidden rounded-[20px] bg-gradient-to-br ${p.gradient}" style="aspect-ratio:4/5">${p.image ? `<img src="${esc(p.image)}" alt="Handmade crochet ${esc(p.name)}" loading="lazy" fetchpriority="low" decoding="async" class="h-full w-full object-cover" />` : `<div class="absolute inset-0 grid place-items-center text-[4.4rem]">${esc(p.emoji)}</div>`}${p.badge ? `<span class="absolute left-3 top-3 z-10 -rotate-6 rounded-full border-2 border-white px-3 py-1 font-display text-[0.72rem] font-semibold shadow-sticker ${sale ? "bg-butter text-ink" : "bg-blush-400 text-white"}">${sale ? "✦" : "♡"} ${esc(p.badge)}</span>` : ""}</div></a>
<div class="flex flex-1 flex-col px-3 pb-3.5 pt-2 sm:px-5 sm:pb-5 sm:pt-3"><p class="text-[0.6rem] uppercase tracking-[0.14em] text-olive-deep sm:text-[0.68rem] sm:tracking-[0.16em]">${esc(p.categoryName)}</p><h3 class="mt-1 font-display text-[0.85rem] font-medium leading-snug sm:mt-1.5 sm:text-xl"><a href="${href}">${esc(p.name)}</a></h3><div class="mt-1 font-serif text-base font-semibold sm:mt-2 sm:text-2xl">${opts.length ? '<span class="mr-1 text-xs font-normal text-ink-soft sm:text-sm">From</span>' : ""}${money(p.displayPrice)}${p.oldPrice && !opts.length ? `<span class="ml-1.5 text-xs font-normal text-warmgray line-through sm:ml-2 sm:text-base">${money(p.oldPrice)}</span>` : ""}</div>
<div class="mt-auto flex flex-col gap-2 pt-3 sm:gap-2.5 sm:pt-4"><span class="${btn} border-[1.5px] border-blush-400 bg-white text-blush-700">${out ? "Sold out" : opts.length ? `Choose ${esc((labels.length === 1 ? labels[0] : "option").toLowerCase())}` : "Add to cart"}</span>${out ? "" : `<span class="${btn} bg-blush-500 text-white">Buy it now</span>`}</div></div></div></li>`;
  }).join("")}</ul>`;
}

// ---------------------------------------------------------------- structured data
// For Google, "returns" means sending back a piece you simply don't want. The shop
// doesn't offer that, so claiming a 7-day return window here would mislead buyers.
// Damaged or wrong pieces are always put right; the linked page says how.
const returnPolicy = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  merchantReturnLink: `${SITE_URL}/return-policy`,
  itemDefectReturnFees: "https://schema.org/FreeReturn",
};
const days = ([minValue, maxValue]) => ({ "@type": "QuantitativeValue", minValue, maxValue, unitCode: "DAY" });
const organization = {
  "@type": "OnlineStore",
  "@id": `${SITE_URL}/#store`,
  name: SITE_NAME,
  url: SITE_URL + "/",
  logo: `${SITE_URL}/logo-192.png`,
  image: `${SITE_URL}/og-image.jpg`,
  description: HOME_DESCRIPTION,
  slogan: "Crochet handcrafted with love",
  founder: { "@type": "Person", name: MAKER },
  email: EMAIL,
  contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: EMAIL, telephone: `+${WHATSAPP_URL.split("/").pop()}`, url: `${SITE_URL}/contact`, areaServed: "IN", availableLanguage: ["en", "hi"] },
  sameAs: [INSTAGRAM_URL],
  areaServed: { "@type": "Country", name: "India" },
  hasMerchantReturnPolicy: returnPolicy,
  currenciesAccepted: "INR",
  paymentAccepted: "UPI, Credit Card, Debit Card, Net Banking, Wallets",
  knowsAbout: ["Crochet", "Amigurumi", "Crochet flowers", "Crochet bags", "Handmade gifts"],
};
const STORE = { "@id": `${SITE_URL}/#store` };
const brand = { "@type": "Brand", name: SITE_NAME };

const breadcrumbs = (trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + path })),
});
const itemList = (name, products) => ({
  "@type": "ItemList", name, numberOfItems: products.length,
  itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/product/${p.slug}`, name: crochetName(p.name) })),
});
const collectionLd = (name, path, description, products) => ({
  "@type": "CollectionPage", name, url: SITE_URL + path, description, inLanguage: "en-IN", isPartOf: { "@id": `${SITE_URL}/#website` }, mainEntity: itemList(name, products),
});
/** faqs: [[question, plain answer], ...] */
const faqLd = (faqs) => faqs?.length
  ? [{ "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }]
  : [];
const guide = (blocks, faqs, products, faqTitle = "Questions people ask") =>
  `<div class="mx-auto mt-16 max-w-3xl">${blocksHtml([...blocks, ["h2", faqTitle], ["faq", faqs]], products)}</div>`;

function productLd(p, cat) {
  const name = crochetName(p.name);
  const url = `${SITE_URL}/product/${p.slug}`;
  const opts = (p.variants || []).filter((v) => v.variant_name);
  const prices = optionPrices(p);
  const images = gallery(p).map(abs);
  const offer = (price, link) => ({
    "@type": "Offer", price, priceCurrency: "INR", url: link,
    availability: (p.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: STORE,
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: price >= FREE_DELIVERY_FROM ? 0 : DELIVERY_CHARGE, currency: "INR" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
      deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: days(MAKING_DAYS), transitTime: days(COURIER_DAYS) },
    },
    hasMerchantReturnPolicy: returnPolicy,
  });
  const about = productText(p);
  const base = {
    name, url, brand,
    description: [p.short_description, ...about.paragraphs, PRODUCT_COPY[p.slug]].filter(Boolean).join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim(),
    ...(images.length ? { image: images } : {}),
    ...(p.reviews?.length ? {
      aggregateRating: { "@type": "AggregateRating", ratingValue: Math.round((p.reviews.reduce((n, r) => n + r.rating, 0) / p.reviews.length) * 10) / 10, reviewCount: p.reviews.length, bestRating: 5 },
      review: p.reviews.slice(0, 5).map((r) => ({
        "@type": "Review", author: { "@type": "Person", name: r.author_name }, datePublished: String(r.created_at || "").slice(0, 10) || undefined,
        reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }, reviewBody: r.body || r.title || undefined,
      })),
    } : {}),
    category: cat ? `Handmade Crochet > ${cat.name}` : "Handmade Crochet",
    ...(p.material && !/^handmade crochet$/i.test(p.material.trim()) ? { material: p.material } : {}),
  };
  if (!opts.length) return { "@type": "Product", sku: p.sku || p.slug, ...base, offers: offer(prices[0], url) };

  // Sold in options: one group, with every option as its own product.
  const label = opts.map((v) => v.color_label).find(Boolean) || "";
  const varies = /colou?r/i.test(label) ? "color" : /size|flower|number|pack|count/i.test(label) ? "size" : "pattern";
  return {
    "@type": "ProductGroup", productGroupID: p.sku || p.slug, ...base, variesBy: [`https://schema.org/${varies}`],
    hasVariant: opts.map((v, i) => ({
      "@type": "Product", sku: `${p.slug}-${v.id}`, name: `${name}, ${v.variant_name}`, description: base.description,
      ...(v.image_url || images[0] ? { image: v.image_url ? abs(photo(v.image_url, 800)) : images[0] } : {}),
      [varies]: v.variant_name, offers: offer(prices[i], `${url}?option=${v.id}`),
    })),
  };
}

// ---------------------------------------------------------------- pages
function productPage(p, products, categories) {
  const cat = p.category || categories.find((c) => c.id === p.category_id);
  const prices = optionPrices(p);
  const low = Math.min(...prices);
  const opts = (p.variants || []).filter((v) => v.variant_name);
  const label = [...new Set(opts.map((v) => v.color_label).filter(Boolean))][0] || "Option";
  const path = `/product/${p.slug}`;
  const name = crochetName(p.name);
  const view = productView(p);
  const photos = gallery(p);
  const out = p.stock === 0;
  const related = relatedPieces(p, products);
  const slash = '<span class="mx-1.5 text-warmgray">/</span>';
  const round = "flex h-12 w-12 items-center justify-center text-lg";
  const body = `<main class="${PAGE}">
<nav aria-label="Breadcrumb" class="text-sm text-ink-soft"><a href="/">Home</a>${slash}<a href="/shop">Shop</a>${cat ? `${slash}<a href="${categoryPath(cat.slug)}">${esc(cat.name)}</a>` : ""}${slash}<span class="text-ink">${esc(p.name)}</span></nav>
<div class="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
<div${photos.length > 1 ? ' class="flex min-w-0 flex-col gap-4 lg:flex-row-reverse"' : ""}><div class="relative w-full overflow-hidden rounded-xl3 bg-gradient-to-br ${view.gradient} shadow-soft ${photos.length > 1 ? "lg:min-w-0 lg:flex-1" : "lg:max-w-[520px]"}" style="aspect-ratio:4/5">${photos[0] ? `<img src="${esc(photos[0])}" alt="Handmade crochet ${esc(p.name)}" fetchpriority="high" class="h-full w-full object-cover" />` : `<span class="absolute inset-0 grid place-items-center text-[9rem]">${esc(view.emoji)}</span>`}</div>
${photos.length > 1 ? `<div class="relative lg:w-20 lg:shrink-0"><div class="flex [scrollbar-width:thin] gap-3 overflow-x-auto lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto">${gallery(p, 480).map((u, i) => `<span class="aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border-2 lg:w-full ${i ? "border-transparent opacity-70" : "border-blush-500"}"><img src="${esc(u)}" alt="${esc(p.name)} — photo ${i + 1}" loading="lazy" decoding="async" class="h-full w-full object-cover" /></span>`).join("")}</div></div>` : ""}</div>
<div class="lg:row-span-2"><p class="${EYEBROW}">${esc(cat?.name || "Handmade")}</p>
<h1 class="heading-display mt-2 text-[clamp(1.9rem,4vw,3rem)] leading-tight">${esc(name)}</h1>
<div class="mt-4 font-serif text-3xl font-semibold">${opts.length ? '<span class="mr-2 text-lg font-normal text-ink-soft">From</span>' : ""}${money(low)}${view.oldPrice && !opts.length ? `<span class="ml-3 text-xl font-normal text-warmgray line-through">${money(view.oldPrice)}</span>` : ""}</div>
<p class="mt-3 text-sm">${out ? '<span class="text-blush-700">Currently sold out</span>' : p.stock <= 3 ? `<span class="text-blush-700">Only ${p.stock} left</span>` : '<span class="text-olive-deep">✓ Taking orders now, made just for you</span>'}</p>
${p.short_description ? `<p class="mt-4 max-w-md font-serif text-lg text-ink-soft">${esc(p.short_description)}</p>` : ""}
${opts.length ? `<div class="mt-6"><p class="mb-3 text-[0.72rem] uppercase tracking-[0.18em] text-ink-soft">${esc(label)}<span class="ml-2 normal-case tracking-normal text-ink-soft">— please choose one</span></p><div class="flex flex-wrap gap-2 rounded-2xl">${opts.map((v, i) => `<span class="flex items-center gap-2 rounded-full border border-blush-200/60 bg-white/60 px-4 py-2.5 text-sm text-ink">${v.image_url ? `<img src="${esc(photo(v.image_url))}" alt="" loading="lazy" decoding="async" class="h-6 w-6 rounded-full border border-blush-200/60 object-cover" />` : ""}<span>${esc(v.variant_name)}</span><span class="text-xs text-ink-soft">${money(prices[i])}</span></span>`).join("")}</div></div>` : ""}
<div class="mt-7 flex items-center gap-4" aria-hidden="true"><div class="flex items-center rounded-full border border-blush-300/60 bg-white/60"><span class="${round}">−</span><span class="w-8 text-center">1</span><span class="${round}">+</span></div><span class="font-serif text-lg text-ink-soft">${money(low)}</span></div>
<div class="mt-7 flex flex-wrap items-center gap-3"><span class="${BTN} px-10 py-4 text-[1.08rem] ${PRIMARY} flex-1 justify-center whitespace-nowrap max-sm:px-4 sm:flex-none ${out ? "opacity-50" : ""}">${out ? "Sold Out" : "Add to Cart"}</span><span class="flex-1 rounded-full border border-blush-300/60 bg-white/60 px-5 py-4 text-center text-[0.84rem] uppercase tracking-[0.12em] text-ink sm:flex-none sm:px-7 ${out ? "opacity-50" : ""}">Buy Now</span><span class="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-blush-300/60 bg-white/60 text-ink-soft" aria-hidden="true">${ICONS.heart}</span></div>
<div class="mt-7 border-t border-blush-200/50 pt-6">${factsHtml(p, low)}</div></div>
<div class="lg:col-start-1">${aboutHtml(p, products)}</div>
</div>
<section class="mt-16 sm:mt-24"><h2 class="heading-display mb-8 text-center text-[clamp(1.8rem,4vw,2.6rem)] sm:mb-10">You May Also Love</h2>${productCards(related, ROW_GRID)}${moreLinksHtml({ ...p, category: cat }, low)}</section></main>`;

  return {
    path, title: productTitle(p), description: productDescription(p, low), image: photos[0], type: "product", body,
    images: photos, priority: "0.8",
    jsonld: [productLd(p, cat), breadcrumbs([["Home", "/"], ["Shop", "/shop"], ...(cat ? [[cat.name, categoryPath(cat.slug)]] : []), [p.name, path]])],
  };
}

function categoryPage(cat, items, products, categories) {
  const seo = CATEGORY_SEO[cat.slug] || {};
  const path = categoryPath(cat.slug);
  const h1 = seo.h1 || cat.name;
  const more = CATEGORY_CONTENT[cat.slug];
  return {
    path, title: seo.title || h1, description: seo.intro || SHOP_DESCRIPTION, image: photo(photoOf(items.find(photoOf)), 800) || undefined, priority: "0.9",
    body: `<main class="${PAGE}">${listHeader("Handmade Crochet", h1, seo.intro)}${toolbar(categories, cat.slug)}${productCards(items)}${more ? guide(more.blocks, more.faqs, products) : ""}</main>`,
    jsonld: [collectionLd(h1, path, seo.intro, items), breadcrumbs([["Home", "/"], ["Shop", "/shop"], [cat.name, path]]), ...faqLd(plainFaqs(more?.faqs, products))],
  };
}

function shopPage(categories, products) {
  const h1 = "Shop All Handmade Crochet";
  return {
    path: "/shop", title: SHOP_TITLE, description: SHOP_DESCRIPTION, priority: "0.9",
    body: `<main class="${PAGE}">${listHeader("The Boutique", h1, SHOP_INTRO)}${toolbar(categories)}${productCards(products)}<h2 class="${H2}">Shop by occasion, person or budget</h2>${linkTiles(giftTiles(products))}<h2 class="${H2}">Good to know before you buy</h2>${linkTiles(guideTiles(products), "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")}</main>`,
    jsonld: [collectionLd(h1, "/shop", SHOP_DESCRIPTION, products), breadcrumbs([["Home", "/"], ["Shop", "/shop"]])],
  };
}

function giftHubPage(categories, products) {
  return {
    path: "/collections", title: GIFT_HUB.title, description: GIFT_HUB.description, priority: "0.8",
    body: `<main class="${PAGE}">${pageHeader({ ...GIFT_HUB, trail: [["Home", "/"], ["Gift ideas", "/collections"]] })}${linkTiles(giftTiles(products))}<h2 class="${H2}">Or shop by type</h2>${linkTiles(categoryTiles(categories, products))}${guide(GIFT_HUB.blocks, GIFT_HUB.faqs, products)}</main>`,
    jsonld: [
      { "@type": "CollectionPage", name: GIFT_HUB.h1, url: `${SITE_URL}/collections`, description: GIFT_HUB.description, hasPart: GIFTS.map((g) => ({ "@type": "CollectionPage", name: g.label, url: SITE_URL + giftPath(g.slug) })) },
      breadcrumbs([["Home", "/"], ["Gift ideas", "/collections"]]), ...faqLd(plainFaqs(GIFT_HUB.faqs, products)),
    ],
  };
}

function giftPage(c, products) {
  const { name, cover } = GIFTS.find((g) => g.slug === c.slug);
  const path = giftPath(c.slug);
  const groups = collectionGroups(c, products);
  const trail = [["Home", "/"], ["Gift ideas", "/collections"], [name, path]];
  return {
    path, title: c.title, description: c.intro, image: c.share || photo(photoOf(products.find((p) => p.slug === cover)), 800) || undefined, priority: "0.9",
    body: `<main class="${PAGE}">${pageHeader({ trail, eyebrow: "Handmade crochet", h1: c.h1, intro: c.intro })}${groups.map((g, i) =>
      `<section${i ? ' class="mt-14"' : ""}>${g.title ? `<h2 class="heading-display mb-5 text-[clamp(1.35rem,3.4vw,1.9rem)] sm:mb-7">${esc(g.title)}</h2>` : ""}${productCards(g.products)}</section>`).join("")}${guide(c.blocks, c.faqs, products)}<h2 class="${H2}">More gift ideas</h2>${linkTiles(giftTiles(products, c.slug))}</main>`,
    jsonld: [collectionLd(c.h1, path, c.intro, groups.flatMap((g) => g.products)), breadcrumbs(trail), ...faqLd(plainFaqs(c.faqs, products))],
  };
}

function guideHubPage(products) {
  return {
    path: "/guides", title: GUIDE_HUB.title, description: GUIDE_HUB.description, priority: "0.6",
    body: `<main class="${PAGE}">${pageHeader({ ...GUIDE_HUB, trail: [["Home", "/"], ["Guides", "/guides"]] })}${linkTiles(guideTiles(products), "grid-cols-2 lg:grid-cols-3")}<h2 class="${H2}">Looking for a gift?</h2>${linkTiles(giftTiles(products))}</main>`,
    jsonld: [breadcrumbs([["Home", "/"], ["Guides", "/guides"]])],
  };
}

function guidePage({ slug, name, cover }, products) {
  const g = GUIDE_CONTENT[slug];
  const path = guidePath(slug);
  const image = photo(photoOf(products.find((p) => p.slug === cover)), 800) || undefined;
  const trail = [["Home", "/"], ["Guides", "/guides"], [name, path]];
  return {
    path, title: g.title, description: g.description, image, type: "article", priority: "0.7",
    body: `<main class="${PAGE}"><article>${pageHeader({ trail, eyebrow: "Crochet guide", h1: g.h1, note: guideDate(g) })}<div class="mx-auto max-w-3xl">${blocksHtml([...g.blocks, ["h2", "Questions people ask"], ["faq", g.faqs]], products)}</div></article><h2 class="${H2}">More crochet guides</h2>${linkTiles(guideTiles(products, slug), "grid-cols-2 lg:grid-cols-4")}</main>`,
    jsonld: [
      {
        "@type": "Article", headline: g.h1, name: g.title, description: g.description, url: SITE_URL + path, mainEntityOfPage: SITE_URL + path, inLanguage: "en-IN",
        ...(image ? { image: [abs(image)] } : {}), datePublished: g.published, dateModified: g.updated || g.published,
        author: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/about` }, publisher: STORE, isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      breadcrumbs(trail), ...faqLd(plainFaqs(g.faqs, products)),
    ],
  };
}

function homePage(categories, products) {
  const marquee = homepage?.marquee?.content?.items?.length ? homepage.marquee.content.items : ["Handmade in small batches", "Free gift wrapping", "Made to order in your colours", "Custom orders welcome", "Stitched with love"];
  return {
    path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION, priority: "1.0",
    body: `<main>${hero()}
<div class="relative -rotate-1 overflow-hidden whitespace-nowrap border-y-4 border-white bg-gradient-to-r from-blush-300 via-blush-400 to-blush-300 py-3.5 text-white shadow-soft"><div class="flex w-max font-display text-lg font-semibold tracking-wide">${marquee.map((t, i) => `<span class="px-6"><b class="mr-1 font-normal text-butter">${["♡", "✿", "✦", "🧶"][i % 4]}</b> ${esc(t)}</span>`).join("")}</div></div>
<section class="container-lux pb-14 pt-12 sm:pb-20 sm:pt-16">${sectionHeading("Viku's Picks", "Crochet Pieces to Start With", "A flower, a bag, a keychain, a cosy muffler. Pick one and we'll make it for you.")}${productCards(homePicks(products), ROW_GRID)}<p class="mt-10 text-center sm:mt-14"><a href="/shop" class="${BTN} ${BTN_MD} ${GHOST}">See All ${products.length} Pieces</a></p></section>
<section class="container-lux py-14 sm:py-20">${sectionHeading("Shop by Type", "Find Your Little Loop", "Every piece is crocheted by hand after you order it.")}${linkTiles(categoryTiles(categories, products), "grid-cols-2 md:grid-cols-5")}</section>
<section class="container-lux py-14 sm:py-20">${sectionHeading("Gift Ideas", "Who Is It For?", "Handmade crochet gifts, sorted by occasion, person and budget.")}${linkTiles(giftTiles(products))}</section>
<section class="container-lux py-14 sm:py-20"><div class="mx-auto max-w-3xl">${blocksHtml([...HOME_BLOCKS, ["h2", "Crochet questions, answered"], ["faq", HOME_FAQS]], products)}</div></section></main>`,
    jsonld: [
      organization,
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL + "/", inLanguage: "en-IN", publisher: STORE },
      ...faqLd(plainFaqs(HOME_FAQS, products)),
    ],
  };
}

function contactPage(faqs) {
  return {
    path: "/contact", priority: "0.6",
    title: "Contact & FAQ — Delivery, Gift Wrapping, Custom Crochet Orders",
    description: "Answers about delivery times, free gift wrapping, custom colours and crochet phone cases — or reach Viku's Little Loops via Instagram, WhatsApp or email.",
    body: `<main class="${PAGE}"><header class="text-center"><span class="${EYEBROW}">Say Hello</span><h1 class="heading-display mt-3 text-[clamp(2.4rem,5.5vw,4rem)]">Let's Chat</h1><p class="mx-auto mt-4 max-w-lg font-serif text-xl text-ink-soft">Questions, custom ideas, or just want to say hi? We'd love to hear from you.</p></header>
<div class="mt-16 grid gap-12 lg:grid-cols-[1.2fr_1fr]"><div aria-hidden="true" class="rounded-xl2 border border-blush-200/50 bg-ivory/80 p-8 shadow-soft md:p-10">${box("Your name", "&#160;", "mb-5")}${box("Email", "&#160;", "mb-5")}${box("Message", "&#160;", "mb-6", TALL)}<span class="${BTN} ${BTN_MD} ${PRIMARY}">Send Message</span><p class="mt-3 text-sm"></p></div>
<div><!--email_off--><div class="flex flex-col gap-3">${[[INSTAGRAM_URL, "@vikuslittleloops"], [WHATSAPP_URL, "Chat on WhatsApp"], [`mailto:${EMAIL}`, EMAIL]].map(([href, label]) => `<a href="${href}" class="flex items-center gap-4 rounded-2xl border border-blush-200/50 bg-white/60 p-5 shadow-soft"><span class="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-blush-200 to-peach text-lg"></span><span class="font-medium">${label}</span></a>`).join("")}</div><!--/email_off-->
<h2 class="heading-display mt-10 text-2xl">Little FAQs</h2><div class="mt-4 space-y-4">${faqs.map(([q, a]) => `<details class="group rounded-2xl border border-blush-200/50 bg-white/60 p-5"><summary class="cursor-pointer list-none font-medium marker:hidden">${esc(q)}</summary><p class="mt-2 font-serif text-base text-ink-soft">${esc(a)}</p></details>`).join("")}</div><p class="mt-5 text-sm"><a href="/return-policy" class="font-semibold text-blush-700 underline underline-offset-4">Read our return policy</a></p></div></div></main>`,
    jsonld: [...faqLd(faqs), breadcrumbs([["Home", "/"], ["Contact", "/contact"]])],
  };
}

function returnsPage(products) {
  const trail = [["Home", "/"], ["Return policy", "/return-policy"]];
  return {
    path: "/return-policy", title: RETURNS.title, description: RETURNS.description, priority: "0.5",
    body: `<main class="${PAGE}">${pageHeader({ trail, eyebrow: "Our promise", h1: RETURNS.h1, intro: RETURNS.intro, note: returnsNote })}<div class="mx-auto max-w-3xl">${showEmail(blocksHtml(RETURNS.blocks, products))}</div></main>`,
    jsonld: [
      { "@type": "WebPage", name: RETURNS.h1, url: `${SITE_URL}/return-policy`, description: RETURNS.description, inLanguage: "en-IN", dateModified: RETURNS.updated, about: STORE, isPartOf: { "@id": `${SITE_URL}/#website` } },
      breadcrumbs(trail),
    ],
  };
}

function aboutPage() {
  const saved = homepage?.about_texts?.content || {};
  const c = ABOUT.creator;
  const paragraphs = saved.creator_body ? saved.creator_body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : c.paragraphs;
  const photo = homepage?.about_creator?.content?.photos?.[0];
  const card = (title, text) => `<div class="rounded-xl3 border border-blush-200/50 bg-ivory/70 p-10 shadow-soft"><h3 class="font-display text-2xl">${esc(title)}</h3><p class="mt-3 font-serif text-lg text-ink-soft">${esc(text)}</p></div>`;
  return {
    path: "/about", title: ABOUT_TITLE, description: ABOUT_DESCRIPTION, image: photo, priority: "0.6",
    body: `<main><header class="relative overflow-hidden px-4 pb-12 pt-28 text-center sm:px-6 sm:pb-16 sm:pt-40"><span class="mb-6 inline-flex items-center gap-2.5 rounded-full border border-blush-300/50 bg-white/60 px-5 py-2 text-[0.72rem] uppercase tracking-[0.25em] text-blush-700"><span class="h-1.5 w-1.5 rounded-full bg-olive"></span> Meet the Creator</span><h1 class="heading-display text-balance text-[clamp(2.8rem,7vw,5.4rem)] font-bold leading-[1.04]">A Little Loop<br /><span class="font-medium italic text-blush-600">of Love</span></h1><p class="mx-auto mt-6 max-w-xl font-serif text-[clamp(1.15rem,2.2vw,1.5rem)] text-ink-soft">${esc(ABOUT.lead)}</p></header>
<div class="container-lux"><p class="mx-auto max-w-3xl py-16 text-center font-serif text-2xl leading-relaxed text-ink md:text-3xl">${esc(ABOUT.story.join(""))}</p>
<div class="grid gap-7 py-10 md:grid-cols-2">${ABOUT.cards.map((b) => card(b.t, b.d)).join("")}</div>
<section class="py-20"><h2 class="heading-display text-center text-[clamp(2rem,4.4vw,3rem)]">The Crafting Process</h2><div class="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">${ABOUT.process.map((b) => card(b.title, b.text)).join("")}</div></section>
<section class="py-12"><h2 class="heading-display text-3xl">${esc(saved.creator_heading || c.heading)}</h2><div class="mt-4 space-y-3.5 font-serif text-lg leading-relaxed text-ink-soft">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}<p class="whitespace-pre-line italic text-blush-600">${esc(saved.creator_signature || c.signature)}</p></div><p class="mt-6"><a href="/shop" class="${BTN} ${BTN_MD} ${PRIMARY}">Explore My Work</a></p></section></div></main>`,
    jsonld: [
      { "@type": "AboutPage", name: ABOUT_TITLE, url: `${SITE_URL}/about`, about: STORE, mainEntity: { "@type": "Person", name: MAKER, alternateName: "Viku", jobTitle: "Crochet artist", worksFor: STORE, url: `${SITE_URL}/about`, sameAs: [INSTAGRAM_URL], ...(photo ? { image: abs(photo) } : {}) } },
      breadcrumbs([["Home", "/"], ["Our story", "/about"]]),
    ],
  };
}

// Look-alikes of the forms in Contact.jsx and CustomOrder.jsx, so the text around them doesn't jump.
const box = (label, hint = "&#160;", place = "", size = "") => `<div class="${place}"><span class="mb-2 block text-sm font-medium">${label}</span><span class="block w-full rounded-2xl border border-blush-300/50 bg-white/80 px-5 py-3.5 text-sm text-warmgray ${size}">${hint}</span></div>`;
const TALL = "mb-1.5 h-[130px]";
function customForm() {
  return `<div aria-hidden="true" class="mx-auto mt-10 max-w-3xl sm:mt-14 rounded-xl3 border border-blush-200/50 bg-ivory/80 p-8 shadow-soft md:p-12"><div class="grid gap-6 md:grid-cols-2">${[
    box("Your name"), box("Email"), box("Preferred colour", "e.g. Blush pink with ivory accents"), box("Size", "Select…"), box("Yarn type (optional)", "No preference"),
    box("Budget (₹, optional)", "e.g. 1500"), box("Needed by (optional)"), box("Have a picture?", "Send it on WhatsApp or Instagram after this form."),
  ].join("")}</div>${box("Describe your dream piece", "Colours, vibe, who it's for, any reference…", "mt-6", TALL)}
<div class="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4"><span class="${BTN} px-10 py-4 text-[1.08rem] ${PRIMARY}">Send Request</span><span class="font-serif text-base text-ink-soft">We reply within 24 hours 🌸</span></div><p class="mt-4 text-sm"></p></div>`;
}

function customPage(products) {
  return {
    path: "/custom-order", title: CUSTOM_TITLE, description: CUSTOM_DESCRIPTION, priority: "0.7",
    body: `<main class="${PAGE}"><header class="mx-auto max-w-2xl text-center"><span class="${EYEBROW}">Made Just For You</span><h1 class="heading-display mt-3 text-balance text-[clamp(2.2rem,5.5vw,4rem)] leading-tight">${esc(CUSTOM.h1)}</h1><p class="mx-auto mt-4 max-w-lg font-serif text-xl text-ink-soft">${esc(CUSTOM.intro)}</p></header>${customForm()}${guide(CUSTOM.blocks, CUSTOM.faqs, products)}</main>`,
    jsonld: [
      { "@type": "Service", name: "Custom crochet orders", serviceType: "Custom handmade crochet", description: CUSTOM_DESCRIPTION, url: `${SITE_URL}/custom-order`, provider: STORE, areaServed: { "@type": "Country", name: "India" } },
      breadcrumbs([["Home", "/"], ["Custom orders", "/custom-order"]]), ...faqLd(plainFaqs(CUSTOM.faqs, products)),
    ],
  };
}

// Saved copy for shoppers. Returns the <link> that every page uses to find it.
async function writeCatalog(categories, products, featuredIds) {
  const orders = { featured: featuredIds };
  for (const sort of ["newest", "best_selling"]) {
    orders[sort] = [];
    for (let page = 1; ; page++) {
      const r = await get(`/products?page=${page}&page_size=100&sort=${sort}`);
      orders[sort].push(...r.items.map((p) => p.id));
      if (page * r.page_size >= r.total) break;
    }
  }
  if (!homepage) throw new Error("no homepage content");
  const faqs = await get("/faqs");
  const json = JSON.stringify({ at: Date.now(), categories, homepage, faqs, orders, products });
  const name = `/data/catalog.${createHash("sha256").update(json).digest("hex").slice(0, 10)}.json`;
  await mkdir(join(DIST, "data"), { recursive: true });
  await writeFile(join(DIST, name), json, "utf8");
  console.log(`prerender: wrote ${name} (${Math.round(json.length / 1024)} KB)`);
  return `<link rel="preload" as="fetch" crossorigin="anonymous" data-catalog href="${name}" />`;
}

// ---------------------------------------------------------------- main
async function main() {
  let template = await readFile(join(DIST, "index.html"), "utf8");
  try {
    manifest = JSON.parse(await readFile(join(DIST, "manifest.json"), "utf8"));
    await rm(join(DIST, "manifest.json")); // only needed here
  } catch { /* pages still work, just load a little slower */ }

  // Put the styles inside each page, so the first view doesn't wait for a second download.
  const css = template.match(/<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/);
  if (css) {
    const styles = await readFile(join(DIST, css[1]), "utf8");
    if (!/<\/style/i.test(styles) && !/url\((?!["']?(data:|\/|https?:))/.test(styles)) template = template.replace(css[0], () => `<style>${styles}</style>`);
  }

  allCategories = (await get("/categories")) || [];
  homepage = await get("/homepage").catch(() => null);
  const list = [];
  for (let page = 1; ; page++) {
    const r = await get(`/products?page=${page}&page_size=100&sort=featured`);
    list.push(...r.items);
    if (page * r.page_size >= r.total) break;
  }
  if (list.length < 10) throw new Error(`only ${list.length} products returned`);

  // Full details (long description, material, care) for each product page.
  const products = (await mapLimit(list, 6, (p) => get(`/products/${p.slug}`))).filter((p) => p && p.is_published !== false);
  // Approved reviews become the stars in Google's results.
  await mapLimit(products, 6, async (p) => { p.reviews = (await get(`/reviews?product_id=${p.id}`, 1).catch(() => null)) || []; });
  const inCategory = (c) => products.filter((p) => (p.category?.id ?? p.category_id) === c.id);
  const shownCategories = allCategories.filter((c) => c.is_active !== false);
  const usedCats = shownCategories.filter((c) => inCategory(c).length);

  let faqs = FAQS;
  try {
    const api = await get("/faqs", 1);
    if (Array.isArray(api) && api.length) faqs = api.map((f) => [f.question, f.answer]);
  } catch { /* keep built-in FAQs */ }

  try {
    const link = await writeCatalog(allCategories, products, list.map((p) => p.id));
    template = template.replace("</head>", () => `    ${link}\n  </head>`);
  } catch (e) {
    console.warn(`prerender: no saved catalogue — ${e.message}`);
  }

  // Pages for shoppers only: a loader until React draws them.
  const loader = (path, root) => ({ path, title: SITE_NAME, noindex: true, body: "", root });
  for (const pg of [
    ...["/cart", "/checkout", "/login", "/account", "/wishlist", "/verify-email", "/forgot-password", "/reset-password"].map((path) => loader(path)),
    { ...loader("/admin", ""), extraHead: ADMIN_HEAD },
  ]) await write(pg.path, render(template, pg));

  const pages = [
    homePage(shownCategories, products),
    shopPage(shownCategories, products),
    ...usedCats.map((c) => categoryPage(c, inCategory(c), products, shownCategories)),
    giftHubPage(shownCategories, products),
    ...COLLECTIONS.map((c) => giftPage(c, products)),
    ...products.map((p) => productPage(p, products, shownCategories)),
    customPage(products),
    guideHubPage(products),
    ...GUIDES.map((g) => guidePage(g, products)),
    aboutPage(),
    contactPage(faqs),
    returnsPage(products),
  ];
  for (const pg of pages) await write(pg.path, render(template, pg));

  await writeFile(join(DIST, "sitemap.xml"), await sitemapXml(pages), "utf8");
  await writeFile(join(DIST, "google-products.xml"), googleFeed(products), "utf8");
  await writeFile(join(DIST, "llms.txt"), llmsTxt({ categories: usedCats, inCategory, products, faqs }), "utf8");

  // Last, because from here on the host answers unknown addresses with a real
  // "404 not found". Until then it hands out the home page for them.
  await write("/404", render(template, loader("/404")));

  console.log(`prerender: wrote ${pages.length} pages (${products.length} products, ${usedCats.length} categories, ${COLLECTIONS.length} gift pages, ${GUIDES.length} guides), sitemap, product feed, llms.txt`);
}

main().catch((e) => {
  console.warn(`prerender: skipped — ${e.stack || e.message}. The site still works as a normal single-page app.`);
});
