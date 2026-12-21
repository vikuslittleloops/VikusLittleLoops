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
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_SEO, FAQS, HOME_DESCRIPTION, HOME_TITLE, INSTAGRAM_URL, MAKER,
  SHOP_DESCRIPTION, SHOP_TITLE, SITE_NAME, SITE_URL,
  categoryPath, productDescription, productTitle,
} from "../src/lib/seoContent.js";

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
const webp = (u) => (u ? u.replace(/(\/ig\/[^?#]+)\.jpe?g$/i, "$1.webp") : u); // half-size copies made from the shop photos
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
    ...jsonld.map(ld),
  ].filter(Boolean).join("\n    ");

  return template
    // Drop the template's own title/description (marked data-prerender in index.html).
    .replace(/<title\s+data-prerender[^>]*>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta\s+data-prerender[^>]*?name="description"[^>]*?\/>\s*/, "")
    .replace("</head>", `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body || ""}</div>`);
}

async function write(path, html) {
  const file = path === "/" ? join(DIST, "index.html") : join(DIST, `${path.replace(/^\//, "")}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html, "utf8");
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
  return `<ul>${products.map((p) => {
    const prices = optionPrices(p);
    const from = Math.min(...prices);
    const img = primaryImage(p);
    return `<li><a href="/product/${esc(p.slug)}">${img ? `<img src="${esc(webp(img))}" alt="Handmade crochet ${esc(p.name)}" width="300" height="225" loading="lazy" decoding="async" />` : ""}<span>${esc(p.name)}</span></a> — ${prices.length > 1 ? "from " : ""}${money(from)}</li>`;
  }).join("")}</ul>`;
}

function categoryNav(categories) {
  return `<nav aria-label="Categories"><ul>${categories.map((c) =>
    `<li><a href="${categoryPath(c.slug)}">${esc(CATEGORY_SEO[c.slug]?.h1 || c.name)}</a></li>`).join("")}</ul></nav>`;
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

  const body = `<main>
<nav aria-label="Breadcrumb"><a href="/shop">Shop</a>${cat ? ` / <a href="${categoryPath(cat.slug)}">${esc(cat.name)}</a>` : ""} / ${esc(p.name)}</nav>
<article>
<p>${esc(cat?.name || "Handmade Crochet")}</p>
<h1>${esc(p.name)}</h1>
<p>${opts.length ? "From " : ""}${money(low)}${opts.length ? ` — ${opts.map((v, i) => `${esc(v.variant_name)}: ${money(prices[i])}`).join(", ")}` : ""}</p>
<p>${inStock ? "In stock — made to order" : "Currently sold out"}</p>
${images.slice(0, 4).map((u, i) => `<img src="${esc(webp(u))}" alt="Handmade crochet ${esc(p.name)}${i ? ` — photo ${i + 1}` : ""}" width="800" height="600" ${i ? 'loading="lazy"' : ""} />`).join("\n")}
${p.short_description ? `<p>${esc(p.short_description)}</p>` : ""}
${longText}
${opts.length ? `<p>${esc(optionLabel[0] || "Options")}: ${opts.map((v) => esc(v.variant_name)).join(", ")}</p>` : ""}
<ul>
${p.material ? `<li>Material: ${esc(p.material)}</li>` : ""}
<li>Ships in 2–3 weeks</li>
${p.care_instructions ? `<li>${esc(p.care_instructions)}</li>` : ""}
<li>Free delivery on orders of ${money(FREE_DELIVERY_FROM)} or more · free gift wrapping</li>
</ul>
</article>
${cat ? `<p><a href="${categoryPath(cat.slug)}">More ${esc(CATEGORY_SEO[cat.slug]?.h1 || cat.name)}</a></p>` : ""}
</main>`;

  return {
    path, title: productTitle(p), description, image: images[0], type: "product", body,
    jsonld: [product, { "@context": "https://schema.org", ...breadcrumbs(trail) }],
  };
}

function categoryPage(cat, products) {
  const seo = CATEGORY_SEO[cat.slug] || {};
  const path = categoryPath(cat.slug);
  const h1 = seo.h1 || cat.name;
  return {
    path,
    title: `${seo.title || `Handmade Crochet ${cat.name}`} | ${SITE_NAME}`,
    description: seo.intro || SHOP_DESCRIPTION,
    image: primaryImage(products[0] || {}),
    body: `<main><nav aria-label="Breadcrumb"><a href="/shop">Shop</a> / ${esc(cat.name)}</nav>
<h1>${esc(h1)}</h1>${seo.intro ? `<p>${esc(seo.intro)}</p>` : ""}
${productCards(products)}</main>`,
    jsonld: [
      { "@context": "https://schema.org", "@type": "CollectionPage", name: h1, url: SITE_URL + path, description: seo.intro, isPartOf: { "@id": `${SITE_URL}/#website` }, mainEntity: itemList(h1, products) },
      { "@context": "https://schema.org", ...breadcrumbs([["Home", "/"], ["Shop", "/shop"], [cat.name, path]]) },
    ],
  };
}

function shopPage(categories, products) {
  return {
    path: "/shop", title: SHOP_TITLE, description: SHOP_DESCRIPTION, image: "/og-image.jpg",
    body: `<main><h1>Shop All Handmade Crochet</h1>
<p>Handmade crochet gifts, made to order: flower bouquets, gift hampers, phone cases, bags, earrings and more.</p>
${categoryNav(categories)}${productCards(products)}</main>`,
    jsonld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Shop All Handmade Crochet", url: `${SITE_URL}/shop`, mainEntity: itemList("All handmade crochet", products) }],
  };
}

function homePage(categories, products) {
  const picks = products.filter((p) => p.is_best_seller || p.is_featured || p.is_new_arrival).slice(0, 12);
  return {
    path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION, image: "/og-image.jpg",
    body: `<main><h1>Handmade Crochet Gifts by ${esc(SITE_NAME)}</h1>
<p>${esc(HOME_DESCRIPTION)}</p>
<h2>Shop by category</h2>${categoryNav(categories)}
${picks.length ? `<h2>Loved pieces</h2>${productCards(picks)}` : ""}
<p><a href="/shop">Shop all handmade crochet</a> · <a href="/custom-order">Custom orders</a> · <a href="/contact">FAQ &amp; contact</a></p></main>`,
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
    body: `<main><h1>Let's Chat</h1><h2>Little FAQs</h2>
${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("\n")}
<p>Instagram: <a href="${INSTAGRAM_URL}">@vikuslittleloops</a></p></main>`,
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
  const [homepage, faqs] = await Promise.all([get("/homepage"), get("/faqs")]);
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

  const allCategories = (await get("/categories")) || [];
  const categories = allCategories.filter((c) => c.is_active !== false);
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
    ...usedCats.map((c) => categoryPage(c, byCat.get(c.id))),
    ...products.map((p) => productPage(p, categories)),
  ];
  for (const pg of pages) await write(pg.path, render(template, pg));
  await writeFile(join(DIST, "llms.txt"), llmsTxt(usedCats, byCat), "utf8");

  console.log(`prerender: wrote ${pages.length} pages (${products.length} products, ${usedCats.length} categories) + llms.txt`);
}

main().catch((e) => {
  console.warn(`prerender: skipped — ${e.message}. The site still works as a normal single-page app.`);
});
