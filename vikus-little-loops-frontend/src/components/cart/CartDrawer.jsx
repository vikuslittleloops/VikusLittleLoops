import { useEffect } from "react";
import { m as motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { FiX, FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { cartKey, useCart } from "@/context/CartContext";
import { lineText } from "@/lib/choices";
import { inr, photo } from "@/lib/format";

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, subtotal, deliveryCharge, total, freeDeliveryThreshold, count } = useCart();
  const { pathname } = useLocation();

  // Going to another page, also with the phone's back button, closes the drawer.
  useEffect(() => setOpen(false), [pathname, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] bg-ink/40 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 right-0 z-[95] flex w-full max-w-md flex-col bg-cream shadow-2xl"
            style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          >
            <div className="flex items-center justify-between border-b border-blush-200/50 px-6 py-5">
              <h3 className="font-display text-xl font-semibold">Your Cart ({count})</h3>
              <button onClick={() => setOpen(false)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-blush-50 hover:text-blush-600">
                <FiX size={22} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="grid flex-1 place-items-center px-6 text-center">
                <div>
                  <p className="text-6xl">🛍️</p>
                  <p className="mt-4 font-serif text-xl text-ink-soft">Your cart is feeling light.</p>
                  <Link
                    to="/shop"
                    onClick={() => setOpen(false)}
                    className="mt-6 inline-block rounded-full bg-gradient-to-br from-blush-400 to-blush-600 px-7 py-3 text-sm uppercase tracking-wide text-white"
                  >
                    Start Shopping
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {items.map((i) => (
                    <div key={cartKey(i)} className="flex gap-4">
                      <Link to={`/product/${i.slug}`} onClick={() => setOpen(false)} className="grid aspect-[4/5] w-20 shrink-0 place-items-center self-start overflow-hidden rounded-xl bg-blush-100">
                        {i.image ? <img src={photo(i.image)} alt={i.name} loading="lazy" decoding="async"  className="h-full w-full object-cover" /> : <span className="text-3xl">{i.emoji}</span>}
                      </Link>
                      <div className="flex-1">
                        <p className="font-display text-base">{i.name}</p>
                        {i.variant_name && <p className="text-xs text-ink">{lineText(i)}</p>}
                        <p className="text-sm text-ink-soft">{inr(i.price)}</p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="flex items-center rounded-full border border-blush-300/60">
                            <button onClick={() => setQty(cartKey(i), i.quantity - 1)} className="flex h-9 w-9 items-center justify-center"><FiMinus size={13} /></button>
                            <span className="w-6 text-center text-sm">{i.quantity}</span>
                            <button onClick={() => setQty(cartKey(i), i.quantity + 1)} className="flex h-9 w-9 items-center justify-center"><FiPlus size={13} /></button>
                          </div>
                          <button onClick={() => remove(cartKey(i))} className="flex h-9 w-9 items-center justify-center text-warmgray hover:text-blush-600"><FiTrash2 size={16} /></button>
                        </div>
                      </div>
                      <p className="font-serif text-base font-medium">{inr(i.price * i.quantity)}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-blush-200/50 px-6 py-5">
                  <div className="flex items-center justify-between text-sm text-ink-soft">
                    <span>Subtotal</span>
                    <span>{inr(subtotal)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-sm text-ink-soft">
                    <span>Delivery</span>
                    {deliveryCharge > 0 ? <span>{inr(deliveryCharge)}</span> : <span className="text-olive-deep">Free</span>}
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-blush-200/50 pt-2 font-serif text-lg">
                    <span>Total</span>
                    <span className="font-semibold">{inr(total)}</span>
                  </div>
                  {deliveryCharge > 0 ? (
                    <p className="mt-1 text-xs text-blush-600">
                      Add {inr(freeDeliveryThreshold - subtotal)} more for free delivery! 🌷
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-ink-soft">Free delivery & gift wrapping 🌸</p>
                  )}
                  <Link
                    to="/checkout"
                    onClick={() => setOpen(false)}
                    className="mt-4 block rounded-full bg-gradient-to-br from-blush-400 to-blush-600 py-3.5 text-center text-sm uppercase tracking-[0.12em] text-white transition hover:shadow-lift"
                  >
                    Checkout
                  </Link>
                  <Link to="/cart" onClick={() => setOpen(false)} className="mt-2 block text-center text-sm text-ink-soft hover:text-blush-600">
                    View full cart
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
