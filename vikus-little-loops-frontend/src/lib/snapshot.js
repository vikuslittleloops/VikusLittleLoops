// A saved copy of the catalogue, written at build time by scripts/prerender.mjs
// and served from the same fast host as the site. Shoppers see it straight away
// while the live API answers in the background (the API can take 30+ seconds to
// wake up after a quiet spell). Live data always replaces it once it arrives,
// and checkout prices are worked out by the server, never from this copy.

let snap = null;

// Waits briefly for the copy; the site works without it, just slower.
export async function loadSnapshot(maxWait = 2500) {
  const href = document.querySelector("link[data-catalog]")?.getAttribute("href");
  if (!href) return;
  const load = fetch(href)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d?.products?.length && d.orders) snap = d; })
    .catch(() => {});
  await Promise.race([load, new Promise((res) => setTimeout(res, maxWait))]);
}

// Marks the copy as old, so React Query still asks the API for fresh data.
const age = { initialDataUpdatedAt: () => snap?.at ?? 0 };

export const saved = (key) => ({ initialData: () => snap?.[key], ...age });

export const savedProduct = (slug) => ({
  initialData: () => snap?.products.find((p) => p.slug === slug),
  ...age,
});

// Same filters, order and page shape as GET /products.
export function savedPage({ page = 1, page_size = 12, sort = "featured", category_id, search, ...rest } = {}) {
  if (!snap || Object.keys(rest).length) return undefined;
  let items;
  if (sort === "price_asc" || sort === "price_desc") {
    const dir = sort === "price_asc" ? 1 : -1;
    items = [...snap.products].sort((a, b) => dir * (Number(a.price) - Number(b.price)) || b.id - a.id);
  } else {
    if (!snap.orders[sort]) return undefined;
    const byId = new Map(snap.products.map((p) => [p.id, p]));
    items = snap.orders[sort].map((id) => byId.get(id)).filter(Boolean);
  }
  if (category_id) items = items.filter((p) => (p.category?.id ?? p.category_id) === category_id);
  if (search) items = items.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const start = (page - 1) * page_size;
  return { items: items.slice(start, start + page_size), total: items.length, page, page_size };
}

/** Every piece in the shop, in its usual order. */
export const savedCatalog = () => ({ initialData: () => savedPage({ page_size: 10_000 })?.items, ...age });

export const savedList = (params) => ({ initialData: () => savedPage(params), ...age });

export const savedPages = (params) => ({
  initialData: () => {
    const first = savedPage({ ...params, page: 1 });
    return first && { pages: [first], pageParams: [1] };
  },
  ...age,
});

// "Show more" while the API is still waking up: use the saved page instead of
// making the shopper wait.
export function orSavedPage(request, params, wait = 2500) {
  const fallback = savedPage(params);
  if (!fallback) return request;
  return Promise.race([
    request.catch(() => fallback),
    new Promise((res) => setTimeout(() => res(fallback), wait)),
  ]);
}
