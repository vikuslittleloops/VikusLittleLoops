// What a product page says besides the photo, name and price. Shared by
// src/pages/Product.jsx and scripts/prerender.mjs. Plain JS, HTML strings.
import { PRODUCT_COPY } from "../content/products.js";
import { blocksHtml, esc, inline, photoOf } from "./blocks.js";
import { CATEGORY_SEO, SITE_URL, WHATSAPP_URL, categoryPath, crochetName, giftLinksFor, needsModel, productText } from "./seoContent.js";

export const FREE_DELIVERY_FROM = 499;
export const DELIVERY_CHARGE = 99;

/** Time, delivery, wrapping, payment and care: what buyers want to know before they click. */
export function factsHtml(p, price) {
  const question = `Hi Viku! I have a question about the ${crochetName(p.name)}: ${SITE_URL}/product/${p.slug}`;
  const ask = `${WHATSAPP_URL}?text=${encodeURIComponent(question).replace(/[()'*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
  const model = needsModel(p.name);
  const facts = [
    ["🧶", "**Made to order for you.** Usually ships in 2–3 weeks."],
    ["🎁", "Free gift wrapping on every order."],
    ["🚚", price >= FREE_DELIVERY_FROM ? "Free delivery in India on this piece." : `Delivery in India is ₹${DELIVERY_CHARGE}, and free from ₹${FREE_DELIVERY_FROM}.`],
    ["🎨", model ? `Write your ${model}, and any colour wish, in the order notes at checkout.` : "Want another colour? Write it in the order notes at checkout."],
    ["💳", "Pay by UPI, card, net banking or wallet. You don't need an account."],
    p.material && !/^handmade crochet$/i.test(p.material.trim()) && ["🧵", `Material: ${p.material}`],
    p.dimensions && ["📏", `Size: ${p.dimensions}`],
    p.weight && ["⚖️", `Weight: ${p.weight}`],
    p.care_instructions && ["💗", `${p.care_instructions} [Washing tips](/guides/how-to-wash-crochet)`],
    ["💬", `Not sure? [Ask Viku on WhatsApp](${ask})`],
  ].filter(Boolean);
  return `<ul class="space-y-2.5 font-serif text-base leading-relaxed text-ink-soft">${facts.map(([icon, text]) =>
    `<li class="flex gap-2.5"><span aria-hidden="true">${icon}</span><span>${inline(text)}</span></li>`).join("")}</ul>`;
}

/** "About this piece": the longer text from the admin panel, then our own lines. */
export function aboutHtml(p, products) {
  const { paragraphs, instagram } = productText(p);
  const texts = [...paragraphs, PRODUCT_COPY[p.slug]].filter(Boolean);
  if (!texts.length && !instagram) return "";
  return blocksHtml([
    ["h2", "About this piece"],
    ...texts.map((t) => ["p", t]),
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
