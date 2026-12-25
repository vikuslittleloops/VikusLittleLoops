import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { gaItem, track } from "@/lib/analytics";

const CartContext = createContext(null);
const KEY = "vll_cart";
const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_CHARGE = 99;

export const cartKey = (i) => `${i.product_id}:${i.variant_id ?? ""}`;

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  // A product bought in two options (e.g. Small and Large) is two cart lines.
  // The cart slides open to show it, except for "Buy now", which goes to checkout.
  const add = (product, qty = 1, show = true) => {
    const key = cartKey(product);
    setItems((prev) => {
      const found = prev.find((i) => cartKey(i) === key);
      if (found) {
        return prev.map((i) =>
          cartKey(i) === key ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { ...product, quantity: qty }];
    });
    if (show) setOpen(true);
    const it = gaItem(product, qty);
    track("add_to_cart", { currency: "INR", value: it.price * qty, items: [it] });
  };

  const remove = (key) => setItems((prev) => prev.filter((i) => cartKey(i) !== key));

  const setQty = (key, quantity) =>
    setItems((prev) =>
      prev
        .map((i) => (cartKey(i) === key ? { ...i, quantity: Math.max(1, quantity) } : i))
        .filter((i) => i.quantity > 0)
    );

  const clear = () => setItems([]);

  const { count, subtotal, deliveryCharge, total } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const i of items) {
      count += i.quantity;
      subtotal += i.price * i.quantity;
    }
    const deliveryCharge = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_CHARGE : 0;
    return { count, subtotal, deliveryCharge, total: subtotal + deliveryCharge };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items, add, remove, setQty, clear, count, subtotal,
        deliveryCharge, total, freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
        open, setOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
