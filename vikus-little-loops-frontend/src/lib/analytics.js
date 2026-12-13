// Google Analytics 4 shop events (the gtag snippet lives in index.html).
// Uses GA's standard ecommerce names so the built-in "Monetisation" and
// "Purchase journey" reports fill in by themselves. Never throws: analytics
// must not break shopping if GA is blocked by an ad blocker.

export function track(event, params = {}) {
  try {
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", event, params);
    }
  } catch {
    /* ignore */
  }
}

// Cart line / product -> GA4 item.
export function gaItem(i, quantity) {
  return {
    item_id: String(i.product_id ?? i.id ?? i.slug),
    item_name: i.name,
    ...(i.variant_name ? { item_variant: i.variant_name } : {}),
    ...(i.category ? { item_category: i.category } : {}),
    item_brand: "Viku's Little Loops",
    price: Number(i.price) || 0,
    quantity: quantity ?? i.quantity ?? 1,
  };
}

export function trackCart(event, lines) {
  const items = lines.map((l) => gaItem(l));
  const value = items.reduce((s, it) => s + it.price * it.quantity, 0);
  track(event, { currency: "INR", value, items });
}
