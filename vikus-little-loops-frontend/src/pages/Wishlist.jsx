import { Link } from "react-router-dom";
import { m as motion } from "framer-motion";
import { FiX, FiShoppingBag } from "react-icons/fi";
import Button from "@/components/ui/Button";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { inr, photo } from "@/lib/format";
import { useCatalog } from "@/lib/hooks";

const btn = "mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-br from-blush-400 to-blush-600 py-2 text-[0.68rem] uppercase tracking-[0.1em] text-white transition hover:shadow-lift sm:mt-3 sm:gap-2 sm:py-2.5 sm:text-[0.74rem] sm:tracking-[0.12em]";

export default function Wishlist() {
  const { items, remove } = useWishlist();
  const { add } = useCart();
  const { data: catalog = [] } = useCatalog();
  // Saved from a card without picking a size or flower count: that happens on its page.
  const needsOption = (i) => !i.variant_id && catalog.find((p) => p.id === i.product_id)?.variants?.some((v) => v.variant_name);

  if (items.length === 0)
    return (
      <main className="container-lux grid min-h-[60vh] place-items-center pt-36 text-center">
        <div>
          <p className="text-7xl">💝</p>
          <h1 className="heading-display mt-5 text-4xl">Your wishlist is empty</h1>
          <p className="mt-3 font-serif text-xl text-ink-soft">Tap the heart on anything you love to save it here.</p>
          <div className="mt-7"><Button to="/shop">Find Something Sweet</Button></div>
        </div>
      </main>
    );

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      <h1 className="heading-display mb-8 text-[clamp(2rem,5vw,3.2rem)] sm:mb-10">Your Wishlist</h1>
      <div className="grid grid-cols-2 gap-3 sm:gap-7 lg:grid-cols-4">
        {items.map((i) => (
          <motion.div
            key={i.product_id}
            layout
            className="group relative overflow-hidden rounded-xl2 bg-ivory shadow-soft"
          >
            <button
              onClick={() => remove(i.product_id)}
              aria-label="Remove"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink-soft shadow-soft hover:text-blush-600"
            >
              <FiX size={16} />
            </button>
            <Link to={`/product/${i.slug}`} className="block">
              <div className="grid aspect-[4/5] place-items-center overflow-hidden bg-blush-100">
                {i.image ? <img src={photo(i.image)} alt={i.name} loading="lazy" decoding="async"  className="h-full w-full object-cover" /> : <span className="text-4xl sm:text-6xl">{i.emoji}</span>}
              </div>
            </Link>
            <div className="p-3 sm:p-5">
              <h3 className="font-display text-[0.85rem] leading-snug sm:text-lg"><Link to={`/product/${i.slug}`}>{i.name}</Link></h3>
              <p className="mt-1 font-serif text-base font-semibold sm:text-xl">{inr(i.price)}</p>
              {needsOption(i) ? (
                <Link to={`/product/${i.slug}`} className={btn}>Choose</Link>
              ) : (
                <button onClick={() => add({ ...i, stock: i.stock ?? 10 })} className={btn}>
                  <FiShoppingBag size={13} />
                  <span className="sm:hidden">Add</span>
                  <span className="hidden sm:inline">Add to Cart</span>
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </main>
  );
}
