// Rupees. Plain JS, for the live site and the build-time pages (scripts/*.mjs).

export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

/** Whole rupees after the discount, rounded the way the server does it (orders.py). */
export const afterDiscount = (price, percent) => (percent > 0 ? Math.round((price * (100 - percent)) / 100) : Number(price));
