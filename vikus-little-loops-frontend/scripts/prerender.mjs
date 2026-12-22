// Runs after `vite build`. Fetches the live catalogue and writes a real HTML
// page for every public URL (home, shop, each category, each product, contact)
// so search engines and AI assistants that don't run JavaScript still read the
// product name, price, description and structured data. React replaces the
// page content as soon as it loads, so shoppers see the normal site.
//
// Also writes /data/catalog.<hash>.json, the saved copy of the shop that the site
// shows while the live API wakes up (src/lib/snapshot.js), and /llms.txt, a plain-text summary of the shop for AI assistants.
//
// Never fails the build: if the API can't be reached, the site ships as a
// plain single-page app, exactly as before.

import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_SEO, FAQS, HOME_DESCRIPTION, HOME_TITLE, INSTAGRAM_URL, MAKER,
  SHOP_DESCRIPTION, SHOP_TITLE, SITE_NAME, SITE_URL,
  categoryPath, productDescription, productTitle,
} from "../src/lib/seoContent.js";
import { img, productView } from "../src/lib/format.js";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const envApi = process.env.VITE_API_URL || "";
const API = envApi.startsWith("https://") ? envApi.replace(/\/+$/, "") : "https://vikus-little-loops-api.onrender.com/api";
const FREE_DELIVERY_FROM = 499;
const DELIVERY_CHARGE = 99;

// ---------------------------------------------------------------- helpers
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = (n) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const abs = (u) => (!u ? null : u.startsWith("http") ? u : SITE_URL + u);
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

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

function salePrice(price, discount) {
  const p = Number(price);
  return discount > 0 ? Math.round(p * (1 - discount / 100)) : p;
}
function optionPrices(p) {
  const opts = (p.variants || []).filter((v) => v.variant_name);
  if (!opts.length) return [salePrice(p.price, p.discount_percent)];
  return opts.map((v) => salePrice(v.price_override ?? p.price, p.discount_percent));
}
const primaryImage = (p) => (p.images?.find((i) => i.is_primary) || p.images?.[0])?.url || null;

// ---------------------------------------------------------------- page code
// Links that fetch a page's own code together with the main code, instead of
// one after the other.
let manifest = {};
const PAGE_FILES = [[/^\/$/, "Home"], [/^\/(shop$|category\/)/, "Shop"], [/^\/product\//, "Product"], [/^\/contact$/, "Contact"], [/^\/about$/, "About"], [/^\/custom-order$/, "CustomOrder"]];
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
function render(template, { path, title, description, image, type = "website", jsonld = [], body, noindex = false }) {
  const url = SITE_URL + (path === "/" ? "/" : path);
  const tag = 'data-prerender=""';
  const head = [
    `<title ${tag}>${esc(title)}</title>`,
    `<meta ${tag} name="description" content="${esc(description)}" />`,
    `<link ${tag} rel="canonical" href="${esc(url)}" />`,
    noindex ? `<meta ${tag} name="robots" content="noindex" />` : "",
    `<meta ${tag} property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta ${tag} property="og:title" content="${esc(title)}" />`,
    `<meta ${tag} property="og:description" content="${esc(description)}" />`,
    `<meta ${tag} property="og:type" content="${type}" />`,
    `<meta ${tag} property="og:url" content="${esc(url)}" />`,
    `<meta ${tag} property="og:locale" content="en_IN" />`,
    image ? `<meta ${tag} property="og:image" content="${esc(abs(image))}" />` : "",
    `<meta ${tag} name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    `<meta ${tag} name="twitter:title" content="${esc(title)}" />`,
    `<meta ${tag} name="twitter:description" content="${esc(description)}" />`,
    image ? `<meta ${tag} name="twitter:image" content="${esc(abs(image))}" />` : "",
    ...pageCode(path),
    ...jsonld.map(ld),
  ].filter(Boolean).join("\n    ");

  return template
    // Drop the template's own title/description (marked data-prerender in index.html).
    .replace(/<title\s+data-prerender[^>]*>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta\s+data-prerender[^>]*?name="description"[^>]*?\/>\s*/, "")
    .replace("</head>", `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${shell(body)}</div>${path === "/" ? OTHER_PAGE : ""}`);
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
// big blurred blobs, which take a basic phone about a second to draw.
let homepage = null;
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
const BTN = "relative inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold tracking-wide text-[0.98rem] px-8 py-3.5";
const PRIMARY = `${BTN} bg-gradient-to-b from-blush-400 to-blush-500 text-white shadow-squish`;
const GHOST = `${BTN} bg-white text-blush-700 border-2 border-blush-200 shadow-[0_5px_0_0_#FFC9DC]`;
const LOADING = '<main class="grid min-h-screen place-items-center" aria-busy="true" aria-label="Loading"><span class="h-12 w-12 animate-spin rounded-full border-2 border-blush-300 border-t-blush-500"></span></main>';
// The host answers addresses without their own file (/cart, /login, ...) with the
// home page, so swap the home content for a loader there.
const OTHER_PAGE = `<script>if(location.pathname!=="/"){var r=document.getElementById("root");if(location.pathname.indexOf("/admin")===0)r.innerHTML="";else r.querySelector("[data-page]").innerHTML=${JSON.stringify(LOADING).replace(/</g, "\\u003c")}}</script>`;

function shell(body) {
  const logo = homepage?.branding?.content?.logo_url;
  const round = "h-11 w-11 items-center justify-center text-ink-soft";
  const links = [["/shop", "Shop"], ["/shop?view=collections", "Collections"], ["/about", "Our Story"], ["/custom-order", "Custom"], ["/contact", "Contact"]];
  return `<nav class="fixed inset-x-0 top-0 z-50 py-4 lg:py-5" style="padding-top:max(env(safe-area-inset-top, 0px), 1rem)"><div class="container-lux flex items-center justify-between rounded-full">
<a href="/" class="mr-2 flex shrink-0 items-center gap-2.5 lg:gap-3"><img src="${esc(logo ? img(logo, 160) : "/logo-192.png")}" alt="${esc(SITE_NAME)}" class="h-9 w-9 rounded-full object-cover shadow-soft ${logo ? "lg:h-10 lg:w-10" : "ring-2 ring-blush-200 lg:h-11 lg:w-11"}" /><span class="whitespace-nowrap font-display text-lg font-bold leading-tight text-blush-700 lg:text-2xl">Viku's <span class="font-cute text-[1.15em] font-bold text-blush-500">Little Loops</span></span></a>
<div class="hidden items-center gap-1 lg:flex">${links.map(([to, label]) => `<a href="${to}" class="rounded-full px-4 py-2 font-display text-[0.98rem] font-medium text-ink-soft">${label}</a>`).join("")}</div>
<div class="flex items-center gap-2 sm:gap-4">${[["/shop", "Shop"], ["/about", "Story"]].map(([to, label]) => `<a href="${to}" class="hidden text-[0.78rem] uppercase tracking-[0.08em] text-ink-soft min-[520px]:inline lg:hidden">${label}</a>`).join("")}<a href="${INSTAGRAM_URL}" aria-label="Instagram @vikuslittleloops" class="hidden ${round} sm:flex">${ICONS.instagram}</a><a href="/account" aria-label="Account" class="flex ${round}">${ICONS.user}</a><a href="/wishlist" aria-label="Wishlist" class="hidden ${round} sm:flex">${ICONS.heart}</a><a href="/cart" aria-label="Cart" class="flex ${round}">${ICONS.bag}</a><span class="flex h-11 w-11 items-center justify-center text-ink lg:hidden">${ICONS.menu}</span></div>
</div></nav><div data-page>${body || LOADING}</div>`;
}

function hero() {
  const h = homepage?.hero || {};
  const c = h.content || {};
  const slide = homepage?.hero_slideshow?.content?.photos?.[0];
  const words = (t) => t.split(" ").map((w, i, all) => `<span class="inline-block overflow-hidden px-[0.06em] pb-[0.08em] align-top">${esc(w)}${i < all.length - 1 ? "&#160;" : ""}</span>`).join("");
  return `<header class="relative grid min-h-[100svh] place-items-center overflow-hidden px-4 pb-16 pt-24 text-center sm:px-6 sm:pt-32 sm:pb-20">
<div class="container-lux">
<a href="${INSTAGRAM_URL}" aria-label="Say hi to Viku on Instagram" class="group relative mx-auto mb-6 flex w-fit items-end gap-3"><span class="relative block"><span class="absolute -inset-1.5 rounded-full bg-[conic-gradient(#F7709E,#FFD36E,#B9A2F2,#7CCBA6,#F7709E)] opacity-90"></span><img src="/mascot.webp" alt="Viku, the maker behind Viku's Little Loops" class="aspect-square rounded-full object-cover relative h-24 w-24 border-4 border-white bg-white sm:h-28 sm:w-28" /></span><span class="relative mb-6 -rotate-3 rounded-2xl rounded-bl-sm border-2 border-white bg-white px-4 py-2 text-left font-cute text-xl leading-tight text-blush-600 shadow-sticker">Hi, I'm Viku! ♡<span class="block font-sans text-xs font-semibold text-ink-soft">say hi @vikuslittleloops</span></span></a>
<span class="sticker mb-7 -rotate-2" style="backdrop-filter:none"><span class="h-2 w-2 rounded-full bg-blush-400"></span>${esc(c.eyebrow || "Handmade Luxury · Crochet Atelier")}<span aria-hidden="true">🧶</span></span>
<h1 class="heading-display text-balance text-[clamp(2.6rem,7.2vw,5.6rem)] font-bold leading-[1.05]"><span>${words(h.title || "Handcrafted with love.")}</span><br /><span class="squiggle font-cute text-[1.18em] font-bold text-blush-500 drop-shadow-[0_3px_0_#FFE1EC]">${words(c.title_accent || "Delivered with Charm")}</span></h1>
<p class="mx-auto mt-5 max-w-xl px-2 font-serif text-[clamp(1rem,2.2vw,1.45rem)] text-ink-soft sm:mt-7 sm:max-w-2xl sm:px-0 sm:text-[clamp(1.15rem,2.2vw,1.55rem)]">${esc(h.subtitle || "Discover cozy, one-of-a-kind crochet creations stitched just for you. From my hands to your home, every package is thoughtfully crafted to brighten your day and beautifully packaged for an exceptional unboxing experience.")}</p>
${slide ? `<div class="relative mx-auto mt-10 w-full max-w-[280px] rotate-2 sm:mt-12 sm:max-w-[320px]"><span class="absolute -left-5 -top-3 z-10 h-7 w-20 -rotate-[28deg] rounded-sm bg-blush-200/90 shadow-sm"></span><span class="absolute -right-5 -top-3 z-10 h-7 w-20 rotate-[28deg] rounded-sm bg-butter/90 shadow-sm"></span><div class="rounded-xl3 border-[6px] border-white bg-white shadow-[0_10px_0_0_#FFC9DC]"><div class="relative overflow-hidden aspect-[4/5] w-full rounded-[32px]"><img src="${esc(img(slide))}" alt="" class="absolute inset-0 h-full w-full object-cover" /></div></div></div>` : ""}
<div class="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:gap-4"><a href="/shop" class="${PRIMARY} w-full max-w-xs sm:w-auto">${esc(c.cta_primary || "Shop Our Creations")}</a><a href="/about" class="${GHOST} w-full max-w-xs sm:w-auto">${esc(c.cta_secondary || "Explore the Collection")}</a></div>
</div><div class="mt-10 flex flex-col items-center gap-1 font-cute text-xl text-blush-500" aria-hidden="true"><span class="text-3xl">🧶</span>scroll for cuteness</div></header>`;
}

function listHeader(eyebrow, h1, intro) {
  return `<header class="mb-8 text-center sm:mb-12"><span class="${EYEBROW}">${esc(eyebrow)}</span><h1 class="heading-display mt-3 text-[clamp(2rem,5vw,3.4rem)]">${esc(h1)}</h1>${intro ? `<p class="mx-auto mt-4 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">${esc(intro)}</p>` : ""}</header>`;
}

function toolbar(categories, activeSlug) {
  const chip = (href, label, active) => `<a href="${href}" class="rounded-full px-4 py-2 text-[0.78rem] tracking-wide ${active ? "bg-blush-500 text-white shadow-soft" : "border border-blush-300/50 bg-white/60 text-ink-soft"}">${esc(label)}</a>`;
  return `<div class="mb-8 flex flex-col gap-4 sm:mb-10"><nav aria-label="Categories" class="flex flex-wrap justify-center gap-2 sm:gap-2.5">${chip("/shop", "All", !activeSlug)}${categories.map((c) => chip(categoryPath(c.slug), `${c.emoji || ""} ${c.name}`.trim(), c.slug === activeSlug)).join("")}</nav>
<div class="flex items-center gap-3" aria-hidden="true"><span class="flex flex-1 items-center rounded-full border border-blush-300/50 bg-white/70 px-4 py-2.5 text-sm text-warmgray">Search…</span><span class="rounded-full border border-blush-300/50 bg-white/70 px-3 py-2.5 text-sm sm:px-4">Featured</span></div></div>`;
}

// ---------------------------------------------------------------- shared bits
const organization = {
  "@type": "OnlineStore",
  "@id": `${SITE_URL}/#store`,
  name: SITE_NAME,
  url: SITE_URL + "/",
  logo: `${SITE_URL}/logo-192.png`,
  image: `${SITE_URL}/og-image.jpg`,
  description: HOME_DESCRIPTION,
  founder: { "@type": "Person", name: MAKER },
  sameAs: [INSTAGRAM_URL],
  areaServed: { "@type": "Country", name: "India" },
  currenciesAccepted: "INR",
  paymentAccepted: "UPI, Credit Card, Debit Card, Net Banking, Wallets",
};
const brand = { "@type": "Brand", name: SITE_NAME };

const breadcrumbs = (trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({
    "@type": "ListItem", position: i + 1, name, item: SITE_URL + (path === "/" ? "/" : path),
  })),
});

const itemList = (name, products) => ({
  "@type": "ItemList",
  name,
  numberOfItems: products.length,
  itemListElement: products.map((p, i) => ({
    "@type": "ListItem", position: i + 1, url: `${SITE_URL}/product/${p.slug}`, name: p.name,
  })),
});

function productCards(products) {
  const btn = "flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full text-[0.78rem] font-semibold sm:h-11 sm:text-sm";
  return `<ul class="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">${products.map((raw) => {
    const p = productView(raw);
    const opts = (raw.variants || []).filter((v) => v.variant_name);
    const labels = [...new Set(opts.map((v) => v.color_label).filter(Boolean))];
    const out = p.stock === 0;
    const href = `/product/${esc(p.slug)}`;
    const sale = p.badge?.includes("%");
    return `<li class="h-full rounded-xl2 border-[3px] border-white bg-white shadow-[0_6px_0_0_#FFC9DC] ring-1 ring-blush-200"><div class="relative flex h-full flex-col overflow-hidden rounded-[24px] bg-ivory">
<a href="${href}" class="block"><div class="relative m-2 overflow-hidden rounded-[20px] bg-gradient-to-br ${p.gradient}" style="aspect-ratio:4/3">${p.image ? `<img src="${esc(p.image)}" alt="Handmade crochet ${esc(p.name)}" loading="lazy" fetchpriority="low" decoding="async" class="h-full w-full object-cover" />` : `<div class="absolute inset-0 grid place-items-center text-[4.4rem]">${esc(p.emoji)}</div>`}${p.badge ? `<span class="absolute left-3 top-3 z-10 -rotate-6 rounded-full border-2 border-white px-3 py-1 font-display text-[0.72rem] font-semibold shadow-sticker ${sale ? "bg-butter text-ink" : "bg-blush-400 text-white"}">${sale ? "✦" : "♡"} ${esc(p.badge)}</span>` : ""}</div></a>
<div class="flex flex-1 flex-col px-3 pb-3.5 pt-2 sm:px-5 sm:pb-5 sm:pt-3"><p class="text-[0.6rem] uppercase tracking-[0.14em] text-olive-deep sm:text-[0.68rem] sm:tracking-[0.16em]">${esc(p.categoryName)}</p><h3 class="mt-1 font-display text-[0.85rem] font-medium leading-snug sm:mt-1.5 sm:text-xl"><a href="${href}">${esc(p.name)}</a></h3><div class="mt-1 font-serif text-base font-semibold sm:mt-2 sm:text-2xl">${opts.length ? '<span class="mr-1 text-xs font-normal text-ink-soft sm:text-sm">From</span>' : ""}${money(p.displayPrice)}${p.oldPrice && !opts.length ? `<span class="ml-1.5 text-xs font-normal text-warmgray line-through sm:ml-2 sm:text-base">${money(p.oldPrice)}</span>` : ""}</div>
<div class="mt-auto flex flex-col gap-2 pt-3 sm:gap-2.5 sm:pt-4"><a href="${href}" class="${btn} border-[1.5px] border-blush-400 bg-white text-blush-700">${out ? "Sold out" : opts.length ? `Choose ${esc((labels.length === 1 ? labels[0] : "option").toLowerCase())}` : "Add to cart"}</a>${out ? "" : `<a href="${href}" class="${btn} bg-blush-500 text-white">Buy it now</a>`}</div></div></div></li>`;
  }).join("")}</ul>`;
}

function categoryNav(categories) {
  return `<nav aria-label="Categories"><ul class="mt-8 flex flex-wrap justify-center gap-2.5">${categories.map((c) =>
    `<li><a href="${categoryPath(c.slug)}" class="block rounded-full border border-blush-300/50 bg-white/60 px-4 py-2 text-sm text-ink-soft">${esc(CATEGORY_SEO[c.slug]?.h1 || c.name)}</a></li>`).join("")}</ul></nav>`;
}

// ---------------------------------------------------------------- pages
function productPage(p, categories) {
  const cat = p.category || categories.find((c) => c.id === p.category_id);
  const prices = optionPrices(p);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const opts = (p.variants || []).filter((v) => v.variant_name);
  const optionLabel = [...new Set(opts.map((v) => v.color_label).filter(Boolean))];
  const images = [...new Set([...(p.images || []).map((i) => i.url), ...opts.map((v) => v.image_url)].filter(Boolean))].map(abs);
  const inStock = (p.stock ?? 0) > 0;
  const path = `/product/${p.slug}`;
  const description = productDescription(p, low);

  const shipping = (price) => ({
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: price >= FREE_DELIVERY_FROM ? 0 : DELIVERY_CHARGE, currency: "INR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 14, maxValue: 21, unitCode: "DAY" },
    },
  });
  const availability = inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const offers = opts.length
    ? {
        "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: low, highPrice: high, offerCount: opts.length,
        availability, url: SITE_URL + path,
        offers: opts.map((v, i) => ({
          "@type": "Offer", name: `${p.name} — ${v.variant_name}`, price: prices[i], priceCurrency: "INR",
          availability, url: SITE_URL + path, shippingDetails: shipping(prices[i]),
          seller: { "@id": `${SITE_URL}/#store` },
        })),
      }
    : {
        "@type": "Offer", price: low, priceCurrency: "INR", availability, url: SITE_URL + path,
        itemCondition: "https://schema.org/NewCondition", shippingDetails: shipping(low),
        seller: { "@id": `${SITE_URL}/#store` },
      };

  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: (p.long_description || p.short_description || description).replace(/\s+/g, " ").trim(),
    image: images,
    sku: p.sku || p.slug,
    brand,
    material: p.material || "Crochet yarn",
    category: cat ? `Handmade Crochet > ${cat.name}` : "Handmade Crochet",
    url: SITE_URL + path,
    offers,
  };

  const trail = [["Home", "/"], ["Shop", "/shop"], ...(cat ? [[cat.name, categoryPath(cat.slug)]] : []), [p.name, path]];
  const longText = (p.long_description || "").split(/\n\s*\n/).filter(Boolean).map((para) => `<p>${esc(para)}</p>`).join("");

  const view = productView(p);
  const photos = (p.images || []).map((i) => i.url);
  const slash = '<span class="mx-1.5 text-warmgray">/</span>';
  const body = `<main class="${PAGE}">
<nav aria-label="Breadcrumb" class="text-sm text-ink-soft"><a href="/shop">Shop</a>${cat ? `${slash}<a href="${categoryPath(cat.slug)}">${esc(cat.name)}</a>` : ""}${slash}<span class="text-ink">${esc(p.name)}</span></nav>
<article class="mt-6 grid gap-12 lg:grid-cols-2">
<div><div class="relative w-full overflow-hidden rounded-xl3 bg-gradient-to-br ${view.gradient} shadow-soft" style="aspect-ratio:4/3">${photos[0] ? `<img src="${esc(img(photos[0], 1200))}" alt="Handmade crochet ${esc(p.name)}" class="h-full w-full object-cover" />` : `<span class="absolute inset-0 grid place-items-center text-[9rem]">${esc(view.emoji)}</span>`}</div>
${photos.length > 1 ? `<div class="mt-4 flex flex-wrap gap-3">${photos.map((u, i) => `<img src="${esc(img(u, 200))}" alt="${esc(p.name)} — photo ${i + 1}" loading="lazy" decoding="async" class="h-20 w-20 rounded-xl border-2 object-cover ${i ? "border-transparent opacity-70" : "border-blush-500"}" />`).join("")}</div>` : ""}</div>
<div><p class="${EYEBROW}">${esc(cat?.name || "Handmade")}</p>
<h1 class="heading-display mt-2 text-[clamp(2rem,4vw,3rem)]">${esc(p.name)}</h1>
<p class="mt-5 font-serif text-3xl font-semibold">${opts.length ? '<span class="mr-2 text-lg font-normal text-ink-soft">From</span>' : ""}${money(low)}${view.oldPrice && !opts.length ? `<span class="ml-3 text-xl font-normal text-warmgray line-through">${money(view.oldPrice)}</span>` : ""}</p>
<div class="mt-5 space-y-4 font-serif text-lg leading-relaxed text-ink-soft">
<p>${inStock ? "In stock — made to order" : "Currently sold out"}</p>
${p.short_description ? `<p>${esc(p.short_description)}</p>` : ""}
${opts.length ? `<p>${esc(optionLabel[0] || "Options")}: ${opts.map((v, i) => `${esc(v.variant_name)} (${money(prices[i])})`).join(", ")}</p>` : ""}
${longText}
<ul>
${p.material ? `<li>Material: ${esc(p.material)}</li>` : ""}
<li>Ships in 2–3 weeks</li>
${p.care_instructions ? `<li>${esc(p.care_instructions)}</li>` : ""}
<li>Free delivery on orders of ${money(FREE_DELIVERY_FROM)} or more · free gift wrapping</li>
</ul>
${cat ? `<p><a href="${categoryPath(cat.slug)}">More ${esc(CATEGORY_SEO[cat.slug]?.h1 || cat.name)}</a></p>` : ""}
</div></div>
</article></main>`;

  return {
    path, title: productTitle(p), description, image: images[0], type: "product", body,
    jsonld: [product, { "@context": "https://schema.org", ...breadcrumbs(trail) }],
  };
}

function categoryPage(cat, products, categories) {
  const seo = CATEGORY_SEO[cat.slug] || {};
  const path = categoryPath(cat.slug);
  const h1 = seo.h1 || cat.name;
  return {
    path,
    title: `${seo.title || `Handmade Crochet ${cat.name}`} | ${SITE_NAME}`,
    description: seo.intro || SHOP_DESCRIPTION,
    image: primaryImage(products[0] || {}),
    body: `<main class="${PAGE}">${listHeader("Handmade Crochet", h1, seo.intro)}${toolbar(categories, cat.slug)}${productCards(products)}</main>`,
    jsonld: [
      { "@context": "https://schema.org", "@type": "CollectionPage", name: h1, url: SITE_URL + path, description: seo.intro, isPartOf: { "@id": `${SITE_URL}/#website` }, mainEntity: itemList(h1, products) },
      { "@context": "https://schema.org", ...breadcrumbs([["Home", "/"], ["Shop", "/shop"], [cat.name, path]]) },
    ],
  };
}

function shopPage(categories, products) {
  return {
    path: "/shop", title: SHOP_TITLE, description: SHOP_DESCRIPTION, image: "/og-image.jpg",
    body: `<main class="${PAGE}">${listHeader("The Boutique", "Shop All Handmade Crochet", "Handmade crochet gifts, made to order: flower bouquets, gift hampers, phone cases, bags, earrings and more.")}${toolbar(categories)}${productCards(products)}</main>`,
    jsonld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Shop All Handmade Crochet", url: `${SITE_URL}/shop`, mainEntity: itemList("All handmade crochet", products) }],
  };
}

function homePage(categories, products) {
  const picks = products.filter((p) => p.is_best_seller || p.is_featured || p.is_new_arrival).slice(0, 12);
  return {
    path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION, image: "/og-image.jpg",
    body: `${hero()}<main class="container-lux py-20 text-center"><h2 class="heading-display text-[clamp(1.9rem,4.4vw,2.8rem)]">Handmade Crochet Gifts by ${esc(SITE_NAME)}</h2>
<p class="mx-auto mt-4 max-w-2xl font-serif text-lg text-ink-soft">${esc(HOME_DESCRIPTION)}</p>
${categoryNav(categories)}
${picks.length ? `<h2 class="heading-display mb-8 mt-16 text-3xl">Loved pieces</h2><div class="text-left">${productCards(picks)}</div>` : ""}
<p class="mt-10"><a href="/shop">Shop all handmade crochet</a> · <a href="/custom-order">Custom orders</a> · <a href="/contact">FAQ &amp; contact</a></p></main>`,
    jsonld: [
      { "@context": "https://schema.org", ...organization },
      { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL + "/", inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#store` } },
    ],
  };
}

function contactPage(faqs) {
  return {
    path: "/contact",
    title: `Contact & FAQ — Delivery, Gift Wrapping, Custom Crochet Orders | ${SITE_NAME}`,
    description: "Answers about delivery times, free gift wrapping, custom colours and crochet phone cases — or reach Viku's Little Loops via Instagram, WhatsApp or email.",
    body: `<main class="${PAGE}"><header class="text-center"><span class="${EYEBROW}">Say Hello</span><h1 class="heading-display mt-3 text-[clamp(2.4rem,5.5vw,4rem)]">Let's Chat</h1><p class="mx-auto mt-4 max-w-lg font-serif text-xl text-ink-soft">Questions, custom ideas, or just want to say hi? We'd love to hear from you.</p></header>
<div class="mx-auto mt-16 max-w-3xl"><h2 class="heading-display text-2xl">Little FAQs</h2><div class="mt-4 space-y-4">${faqs.map(([q, a]) => `<div class="rounded-2xl border border-blush-200/50 bg-white/60 p-5"><h3 class="font-medium">${esc(q)}</h3><p class="mt-2 font-serif text-base text-ink-soft">${esc(a)}</p></div>`).join("")}</div>
<p class="mt-8">Instagram: <a href="${INSTAGRAM_URL}">@vikuslittleloops</a></p></div></main>`,
    jsonld: [{
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    }],
  };
}

function simplePage(path, title, description) {
  return { path, title: `${title} | ${SITE_NAME}`, description, image: "/og-image.jpg", body: "" };
}

function llmsTxt(categories, byCat) {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${HOME_DESCRIPTION}`,
    "",
    `${SITE_NAME} is an Indian online shop of handmade crochet gifts and accessories, crocheted by hand by ${MAKER} ("Viku").`,
    `Every piece is made to order and usually ships in 2–3 weeks. Delivery is free on orders of ${money(FREE_DELIVERY_FROM)} or more (otherwise ${money(DELIVERY_CHARGE)}), gift wrapping is free, colours can be customised and custom orders are welcome.`,
    `Payments: UPI, cards, net banking and wallets via Razorpay. Instagram: ${INSTAGRAM_URL}`,
    "",
    "## Key pages",
    `- [Shop all handmade crochet](${SITE_URL}/shop)`,
    `- [Custom orders](${SITE_URL}/custom-order)`,
    `- [FAQ & contact](${SITE_URL}/contact)`,
    `- [About the maker](${SITE_URL}/about)`,
    "",
  ];
  for (const c of categories) {
    const items = byCat.get(c.id) || [];
    if (!items.length) continue;
    const seo = CATEGORY_SEO[c.slug] || {};
    lines.push(`## ${seo.h1 || c.name}`, "", `[${seo.h1 || c.name}](${SITE_URL}${categoryPath(c.slug)})${seo.intro ? `: ${seo.intro}` : ""}`, "");
    for (const p of items) {
      const prices = optionPrices(p);
      const opts = (p.variants || []).filter((v) => v.variant_name);
      const price = opts.length ? `from ${money(Math.min(...prices))} (${opts.map((v, i) => `${v.variant_name} ${money(prices[i])}`).join(", ")})` : money(prices[0]);
      lines.push(`- [${p.name}](${SITE_URL}/product/${p.slug}): ${price}${p.short_description ? ` — ${p.short_description.replace(/\s+/g, " ").trim()}` : ""}`);
    }
    lines.push("");
  }
  return lines.join("\n");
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

  const allCategories = (await get("/categories")) || [];
  const categories = allCategories.filter((c) => c.is_active !== false);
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

  const byCat = new Map();
  for (const p of products) {
    const id = p.category?.id ?? p.category_id;
    if (!byCat.has(id)) byCat.set(id, []);
    byCat.get(id).push(p);
  }
  const usedCats = categories.filter((c) => byCat.get(c.id)?.length);

  let faqs = FAQS;
  try {
    const api = await get("/faqs", 1);
    if (Array.isArray(api) && api.length) faqs = api.map((f) => [f.question, f.answer]);
  } catch { /* keep built-in FAQs */ }

  try {
    const link = await writeCatalog(allCategories, products, list.map((p) => p.id));
    template = template.replace("</head>", `    ${link}\n  </head>`);
  } catch (e) {
    console.warn(`prerender: no saved catalogue — ${e.message}`);
  }

  const pages = [
    homePage(usedCats, products),
    shopPage(usedCats, products),
    contactPage(faqs),
    simplePage("/about", "About the Maker — Handmade Crochet by Varnika Agarwal", `Meet ${MAKER}, the maker behind ${SITE_NAME}: handmade crochet gifts and accessories, crocheted by hand in small batches in India.`),
    simplePage("/custom-order", "Custom Crochet Orders — Personalised Handmade Gifts", "Order a custom crochet gift: choose colours, designs and sizes for bouquets, phone cases, bag charms, hampers and more. Handmade to order in India."),
    ...usedCats.map((c) => categoryPage(c, byCat.get(c.id), categories)),
    ...products.map((p) => productPage(p, categories)),
  ];
  for (const pg of pages) await write(pg.path, render(template, pg));
  await writeFile(join(DIST, "llms.txt"), llmsTxt(usedCats, byCat), "utf8");

  console.log(`prerender: wrote ${pages.length} pages (${products.length} products, ${usedCats.length} categories) + llms.txt`);
}

main().catch((e) => {
  console.warn(`prerender: skipped — ${e.message}. The site still works as a normal single-page app.`);
});
