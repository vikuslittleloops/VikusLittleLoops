// What a shopper can choose on a piece: its lists (Size, Colour, ...) and every
// combination of them that can be bought, with its price. The admin form writes both
// (src/admin/lib/choices.js). Shared by the live site and the build-time pages
// (scripts/*.mjs), so a price is the same everywhere. Plain JS.
import { afterDiscount, inr } from "./money.js";

/** lists: [{ name, values: [{ name, hex, image_url, extra }] }]
 * combos: [{ ...variant, picks: ["Small", "Pink"], price }], one pick from each list */
export function choicesOf(p) {
  const combos = (p?.variants || [])
    .filter((v) => v.variant_name)
    .map((v) => ({ ...v, picks: v.picks || [v.variant_name], price: afterDiscount(v.price_override ?? p.price, p.discount_percent) }));
  if (!combos.length) return { lists: [], combos };
  const lists = p.options?.length
    ? p.options.map((list, at) => ({
        name: list.name,
        values: list.values
          .filter((v) => combos.some((c) => c.picks[at] === v.name))
          .map((v) => ({ ...v, extra: v.extra ? afterDiscount(v.extra, p.discount_percent) : 0 })),
      }))
    // Saved before a piece could have more than one list: the variants are the list.
    : [{ name: combos.find((c) => c.color_label)?.color_label || "Option", values: combos.map((c) => ({ name: c.variant_name, image_url: c.image_url })) }];
  return { lists, combos };
}

/** Whether a combination has these picks. What isn't chosen yet, and the list `except`, don't count. */
export const fits = (combo, picks, except) => picks.every((name, at) => !name || at === except || combo.picks[at] === name);

/** The price of every combination, or the one price of a piece without choices. */
export function pricesOf(p) {
  const { combos } = choicesOf(p);
  return combos.length ? combos.map((c) => c.price) : [afterDiscount(p.price, p.discount_percent)];
}

/** What to show as the price with these picks: the lowest that is still possible, whether
 * it can get higher ("From ₹699"), and if it can't, what it was before the discount. */
export function priceFor(p, picks = []) {
  const left = choicesOf(p).combos.filter((c) => fits(c, picks));
  const all = left.length ? left.map((c) => c.price) : pricesOf(p);
  const price = Math.min(...all);
  const varies = all.some((n) => n > price);
  return { price, varies, before: p.discount_percent > 0 && !varies ? Number(left[0]?.price_override ?? p.price) : null };
}

/** The price next to a value: "₹699", or "+₹50" in a list that only adds something.
 * Empty when it makes no difference which value is chosen. */
export function priceNote({ lists, combos }, at, value, picks = []) {
  const { values } = lists[at];
  if (values.some((v) => v.extra)) return value.extra ? `+${inr(value.extra)}` : "";
  const low = ({ name }) => Math.min(...combos.filter((c) => c.picks[at] === name && fits(c, picks, at)).map((c) => c.price));
  const price = low(value);
  return Number.isFinite(price) && values.some((v) => Number.isFinite(low(v)) && low(v) !== price) ? inr(price) : "";
}

/** "Choose size", or "Choose options" when there is more than one thing to choose. */
export const chooseText = (lists) => `Choose ${lists.length === 1 ? lists[0].name.toLowerCase() : "options"}`;

/** What was chosen, for the cart: "Size: Small · Colour: Pink". */
export const picksText = (lists, picks) => lists.map((list, at) => `${list.name}: ${picks[at]}`).join(" · ");
/** The same from a line in the cart. Lines that were saved before this have the two older fields. */
export const lineText = (line) => line.chosen || (line.variant_name ? `${line.option_label || "Option"}: ${line.variant_name}` : "");
