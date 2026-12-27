// What a product page says besides the photo, name and price. Shared by
// src/pages/Product.jsx and scripts/prerender.mjs. Plain JS, HTML strings.
import { PRODUCT_COPY } from "../content/products.js";
import { PRODUCT_TIPS } from "../content/productTips.js";
import { blocksHtml, esc, inline, money, photoOf, priceRange } from "./blocks.js";
import { CATEGORY_SEO, SITE_URL, WHATSAPP_URL, categoryPath, crochetName, giftLinksFor, needsModel, productText } from "./seoContent.js";

export const FREE_DELIVERY_FROM = 499;
export const DELIVERY_CHARGE = 99;
// Days, for Google and the product feed. The pages say "2–3 weeks" and "about 4–6 days".
export const MAKING_DAYS = [14, 21];
export const COURIER_DAYS = [4, 6];

/** Time, delivery, wrapping, payment and care: what buyers want to know before they click. */
export function factsHtml(p, price) {
  const question = `Hi Viku! I have a question about the ${crochetName(p.name)}: ${SITE_URL}/product/${p.slug}`;
  const ask = `${WHATSAPP_URL}?text=${encodeURIComponent(question).replace(/[()'*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
  const model = needsModel(p.name);
  const facts = [
    ["🧶", "**Handmade to order for you by Viku.** Usually ships in 2–3 weeks, then about 4–6 days with the courier."],
    ["🎁", "Free gift wrapping on every order."],
    ["🚚", price >= FREE_DELIVERY_FROM ? "Free delivery in India on this piece." : `Delivery in India is ₹${DELIVERY_CHARGE}, and free from ₹${FREE_DELIVERY_FROM}.`],
    ["🎨", model ? `Write your ${model}, and any colour wish, in the order notes at checkout.` : "Want another colour? Write it in the order notes at checkout."],
    ["💳", "Pay by UPI, card, net banking or wallet. You don't need an account."],
    p.material && !/^handmade crochet$/i.test(p.material.trim()) && ["🧵", `Material: ${p.material}`],
    p.dimensions && ["📏", `Measurements: ${p.dimensions}`],
    p.weight && ["⚖️", `Weight: ${p.weight}`],
    ...(p.details || []).map((d) => ["✨", `${d.label}: ${d.value}`]),
    p.care_instructions && ["💗", `${p.care_instructions} [Washing tips](/guides/how-to-wash-crochet)`],
    ["🩹", "Arrived damaged or wrong? Tell us within 7 days and we'll make you a new one. [Return policy](/return-policy)"],
    ["💬", `Not sure? [Ask Viku on WhatsApp](${ask})`],
  ].filter(Boolean);
  return `<ul class="space-y-2.5 font-serif text-base leading-relaxed text-ink-soft">${facts.map(([icon, text]) =>
    `<li class="flex gap-2.5"><span aria-hidden="true">${icon}</span><span>${inline(text)}</span></li>`).join("")}</ul>`;
}

/** "Make it a set": the pieces that go with this one and what they cost together today. */
export function setText(p, products) {
  const others = (PRODUCT_TIPS[p.slug]?.[2] || [])
    .map((slug) => products.find((x) => x.slug === slug))
    .filter((x) => x && x.stock !== 0 && x.is_published !== false);
  if (!others.length || p.stock === 0) return "";
  const low = (x) => priceRange(x)[0];
  const from = (x) => (priceRange(x)[1] > low(x) ? "from " : "");
  const list = others
    .map((x) => `the [${x.name.replace(/^the\s+/i, "").replace(/[[\]]/g, "")}](/product/${x.slug}) (${from(x)}${money(low(x))})`)
    .join(" and ");
  if (low(p) >= FREE_DELIVERY_FROM) return `**Goes well with** ${list}.`;
  const total = [p, ...others].reduce((sum, x) => sum + low(x), 0);
  const costs = `it comes to ${[p, ...others].some(from) ? "about " : ""}${money(total)}`;
  return `**Make it a set:** with ${list} ${costs}, ${total >= FREE_DELIVERY_FROM ? "so delivery in India is free" : "and you pay for delivery only once"}.`;
}

/** "About this piece": the longer text from the admin panel, our own lines, then tips and a matching set. */
export function aboutHtml(p, products) {
  const { paragraphs, instagram } = productText(p);
  const texts = [...paragraphs, PRODUCT_COPY[p.slug]].filter(Boolean);
  const tips = PRODUCT_TIPS[p.slug];
  const set = setText(p, products);
  if (!texts.length && !tips && !instagram) return "";
  return blocksHtml([
    ["h2", "About this piece"],
    ...texts.map((t) => ["p", t]),
    ...(tips ? [["h3", tips[0]], ["p", tips[1]]] : []),
    ...(set ? [["p", set]] : []),
    ...(instagram ? [["p", `[Watch it on Instagram](${instagram})`]] : []),
  ], products);
}

/** Others from the same category, starting after this one, so every piece gets linked. */
export function relatedPieces(p, products, count = 4) {
  const cat = (x) => x.category?.id ?? x.category_id;
  const after = (list) => {
    const i = list.findIndex((x) => x.id === p.id);
    return [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))].filter((x) => x.stock !== 0 && photoOf(x));
  };
  return [...new Set([...after(products.filter((x) => cat(x) === cat(p))), ...after(products)])].slice(0, count);
}

/** Links to the pages this piece belongs to. */
export function moreLinksHtml(p, price) {
  const cat = p.category;
  const links = [...(cat ? [[`All ${CATEGORY_SEO[cat.slug]?.h1 || cat.name}`, categoryPath(cat.slug)]] : []), ...giftLinksFor(p, price)];
  return `<nav aria-label="More like this" class="mt-8 flex flex-wrap justify-center gap-2.5 sm:mt-10">${links.map(([label, href]) =>
    `<a href="${href}" class="rounded-full border border-blush-300/60 bg-white/70 px-5 py-2.5 font-display text-sm font-medium text-blush-700 hover:bg-white">${esc(label)} →</a>`).join("")}</nav>`;
}
