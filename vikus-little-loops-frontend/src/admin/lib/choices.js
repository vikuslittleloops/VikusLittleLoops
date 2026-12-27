// Sizes, colours and other choices in the product form. The form edits lists:
//   { key, kind, name, adds, values: [{ key, name, money, hex, image_url, image_public_id }] }
// and saves them as the product's `options`, together with one variant for every
// combination (Small + Pink, ...), which is what the shop sells (src/lib/choices.js).
//
// Keys stay while names change: a renamed size is still the same variant, so carts
// and past orders that point at it stay right.
//   ids: which variant a combination is     off: the combinations that aren't made
// Both use the keys of its values, joined.

export const MAX_COMBOS = 100;
export const SIZES = [["Small"], ["Medium"], ["Large"], ["Extra large"], ["Free size"]];
export const COLOURS = [
  ["White", "#ffffff"], ["Cream", "#fdf1d3"], ["Beige", "#e0c9a6"], ["Brown", "#8b5a2b"], ["Black", "#222222"], ["Grey", "#9d9d9d"],
  ["Red", "#cc2936"], ["Maroon", "#7b1e2b"], ["Pink", "#f4a6c0"], ["Hot pink", "#e64c8c"], ["Peach", "#ffc4a3"], ["Orange", "#f28c38"],
  ["Yellow", "#ffd84d"], ["Mustard", "#d49b1f"], ["Green", "#4f9d5d"], ["Sage green", "#a9bfa0"], ["Mint", "#b5e5cf"], ["Sky blue", "#9fd0f2"],
  ["Blue", "#3f78c9"], ["Navy", "#22335c"], ["Lavender", "#c9b6ea"], ["Purple", "#7d4fa8"],
];

/** The dot for a colour's name: "Dusty pink" gets the pink one. Empty when no colour is named. */
export function hexFor(name) {
  const [first] = COLOURS
    .map(([colour, hex]) => ({ hex, length: colour.length, at: name.search(new RegExp(`\\b${colour.replace(" ", "\\s*")}\\b`, "i")) }))
    .filter((c) => c.at >= 0)
    .sort((a, b) => a.at - b.at || b.length - a.length);
  return first?.hex || "";
}

let count = 0;
export const newKey = () => `k${++count}`;
export const newValue = (name = "", hex = "") => ({ key: newKey(), name, money: "", hex, image_url: null, image_public_id: null });

const kindOf = (name) => (/^sizes?$/i.test(name) ? "size" : /^colou?rs?$/i.test(name) ? "colour" : "other");
const hasMoney = (list) => list.values.some((v) => Number(v.money));

/** One list says what the piece costs, the others can only add something to that.
 * A list keeps its role as long as it has amounts in it. */
function settle(lists) {
  const main = lists.find((l) => !l.adds && hasMoney(l)) || lists.find((l) => !hasMoney(l) && l.kind !== "colour") || lists.find((l) => !hasMoney(l));
  return lists.map((l) => (hasMoney(l) ? l : { ...l, adds: l !== main }));
}

/** Sizes come first, then colours, then the rest. */
export function withList(lists, kind) {
  const list = { key: newKey(), kind, name: { size: "Size", colour: "Colour", other: "" }[kind], adds: false, values: [] };
  const rank = (l) => ["size", "colour", "other"].indexOf(l.kind);
  return settle([...lists.filter((l) => rank(l) <= rank(list)), list, ...lists.filter((l) => rank(l) > rank(list))]);
}
export const withoutList = (lists, key) => settle(lists.filter((l) => l.key !== key));

/** What the form starts with. A piece saved before there could be several lists has one, made of its variants. */
export function toLists(p = {}) {
  const variants = (p.variants || []).filter((v) => v.variant_name);
  const differ = variants.some((v) => Number(v.price_override) && Number(v.price_override) !== Number(p.price));
  const saved = p.options?.length ? p.options : !variants.length ? [] : [{
    name: variants.find((v) => v.color_label)?.color_label || "",
    values: variants.map((v) => ({ ...v, name: v.variant_name, price: differ && v.price_override })),
  }];
  const lists = saved.map((list) => ({
    key: newKey(), kind: kindOf(list.name), name: list.name, adds: list.values.some((v) => v.extra),
    values: list.values.map((v) => ({
      ...newValue(v.name, v.hex), money: Number(v.price || v.extra) ? String(Number(v.price || v.extra)) : "",
      image_url: v.image_url || null, image_public_id: v.image_public_id || null,
    })),
  }));
  const ids = Object.fromEntries(variants.map((v) =>
    [(v.picks || [v.variant_name]).map((name, at) => lists[at]?.values.find((x) => x.name === name)?.key).join(), v.id]));
  return { lists: settle(lists), ids, off: combinations({ lists, off: [] }).map((c) => c.key).filter((key) => !ids[key]) };
}

const filled = (lists) => lists.filter((l) => l.values.length);
const howMany = (lists) => filled(lists).reduce((n, l) => n * l.values.length, filled(lists).length && 1);

/** Every combination: { key, values, made, cost }. `price` is what the piece costs without own prices. */
export function combinations({ lists, off, price }) {
  const used = filled(lists);
  if (!used.length || howMany(lists) > MAX_COMBOS) return [];
  const main = used.findIndex((l) => !l.adds);
  return used
    .reduce((rows, list) => rows.flatMap((row) => list.values.map((v) => [...row, v])), [[]])
    .map((values) => {
      const key = values.map((v) => v.key).join();
      const extras = values.reduce((sum, v, at) => (at === main ? sum : sum + Number(v.money)), 0);
      return { key, values, made: !off.includes(key), cost: Math.round(((Number(values[main]?.money) || Number(price)) + extras) * 100) / 100 };
    });
}

/** The list in which every value has its own price, so the piece itself needs none. */
export const pricedList = (lists) => filled(lists).find((l) => !l.adds && l.values.every((v) => Number(v.money)));

/** What is saved: the lists, every combination that is made, and the piece's price. */
export function fromLists({ lists, ids, off, price }) {
  const used = filled(lists);
  const made = combinations({ lists, off, price }).filter((c) => c.made);
  // The shop sorts by this price. When every size has its own, it is the lowest.
  const from = pricedList(lists) && made.length ? Math.min(...made.map((c) => c.cost)) : Number(price);
  const colour = used.findIndex((l) => l.kind === "colour");
  const label = used.map((l) => l.name.trim()).filter(Boolean).join(" & ").slice(0, 80);
  return {
    price: from,
    options: used.map((l) => ({
      name: l.name.trim(),
      values: l.values.map((v) => ({
        name: v.name.trim(), [l.adds ? "extra" : "price"]: Number(v.money) || undefined, hex: v.hex || undefined,
        image_url: v.image_url || undefined, image_public_id: v.image_public_id || undefined,
      })),
    })),
    variants: made.map(({ key, values, cost }) => {
      const photo = values[colour]?.image_url ? values[colour] : values.find((v) => v.image_url);
      const picks = values.map((v) => v.name.trim());
      return {
        ...(ids[key] && { id: ids[key] }), variant_name: picks.join(", "), color_label: label || null, picks,
        price_override: cost === from ? null : cost, image_url: photo?.image_url || null, image_public_id: photo?.image_public_id || null,
      };
    }),
  };
}

const twice = (names) => names.map((n) => n.trim()).find((n, i, all) => n && all.some((other, at) => at < i && other.toLowerCase() === n.toLowerCase()));

/** What has to be changed before the choices can be saved, in words for the shop owner. */
export function choicesProblem({ lists, off }) {
  const used = filled(lists);
  const list = twice(used.map((l) => l.name));
  if (list) return `“${list}” is there twice. Please rename or remove one.`;
  for (const { name, values } of used) {
    const value = twice(values.map((v) => v.name));
    if (value) return `“${value}” is there twice${name.trim() && ` under ${name.trim()}`}. Please rename or remove one.`;
  }
  if (howMany(lists) > MAX_COMBOS) return `These choices make ${howMany(lists)} combinations, and a piece can have ${MAX_COMBOS} at most. Please take out a few.`;
  const all = combinations({ lists, off });
  if (all.length && !all.some((c) => c.made)) return "Every combination is unticked, so there would be nothing to buy. Please tick at least one.";
  return null;
}
