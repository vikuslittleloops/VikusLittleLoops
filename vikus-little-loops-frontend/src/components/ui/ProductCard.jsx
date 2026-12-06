import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { FiHeart, FiShoppingBag, FiEye, FiZap } from "react-icons/fi";
import { fadeUp } from "@/lib/motion";
import { productView, inr } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";
import { useQuickView } from "@/context/QuickViewContext";

export default function ProductCard({ product }) {
  const p = productView(product);
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const { open: openQuickView } = useQuickView();
  const navigate = useNavigate();
  const wished = has(p.id);
  const out = p.stock === 0;

  const mini = {
    product_id: p.id,
    slug: p.slug,
    name: p.name,
    image: p.image,
    emoji: p.emoji,
    price: p.displayPrice,
    stock: p.stock,
  };

  const addToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (out) return;
    add(mini);
    toast(`${p.name} added to cart`);
  };

  const buyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (out) return;
    add(mini);
    navigate("/cart");
  };

  const toggleWish = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(mini);
    toast(wished ? "Removed from wishlist" : "Saved to wishlist", "wish");
  };

  const quickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openQuickView(p.slug);
  };

  return (
    <div className="rounded-xl2 border-[3px] border-white bg-white shadow-[0_6px_0_0_#FFC9DC] ring-1 ring-blush-200 transition-shadow duration-300 hover:shadow-[0_10px_0_0_#FFAECA]">
      <motion.div
        variants={fadeUp}
        whileHover={{ y: -8, rotate: -1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        className="group relative overflow-hidden rounded-[24px] bg-ivory"
      >
        <Link to={`/product/${p.slug}`} className="block">
          {/* Image frame — strictly 4:3 */}
          <div
            className={`relative m-2 overflow-hidden rounded-[20px] bg-gradient-to-br ${p.gradient}`}
            style={{ aspectRatio: "4/3" }}
          >
            {p.image ? (
              <img
                src={p.image}
                alt={p.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1100ms] ease-lux group-hover:scale-110"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-[4.4rem] transition-transform duration-[1100ms] ease-lux group-hover:scale-110 group-hover:rotate-3">
                {p.emoji}
              </div>
            )}

            {p.badge && (
              <span
                className={`absolute left-3 top-3 z-10 -rotate-6 rounded-full border-2 border-white px-3 py-1 font-display text-[0.72rem] font-semibold shadow-sticker ${
                  p.badge.includes("%") ? "bg-butter text-ink" : "bg-blush-400 text-white"
                }`}
              >
                {p.badge.includes("%") ? "✦ " : "♡ "}
                {p.badge}
              </span>
            )}

            {out && (
              <span className="absolute right-4 top-4 z-10 rounded-full bg-ink/80 px-3 py-1.5 text-[0.62rem] uppercase tracking-widest text-white">
                Sold out
              </span>
            )}

          </div>
        </Link>

        <div className="absolute right-2 top-2 z-20 flex flex-col gap-1.5 sm:right-3.5 sm:top-3.5 sm:gap-2">
          <button
            onClick={toggleWish}
            aria-label="Add to wishlist"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-warmgray opacity-100 shadow-soft backdrop-blur transition-all duration-500 ease-lux hover:scale-110 sm:h-10 sm:w-10 sm:-translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            <FiHeart className={wished ? "fill-blush-500 text-blush-500" : ""} size={15} />
          </button>
          <button
            onClick={quickView}
            aria-label="Quick view"
            className="hidden h-10 w-10 place-items-center rounded-full bg-white/90 text-warmgray shadow-soft backdrop-blur transition-all delay-75 duration-500 ease-lux hover:scale-110 hover:text-blush-600 sm:grid sm:-translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            <FiEye size={18} />
          </button>
        </div>

        <div className="p-3 sm:p-6">
          <p className="text-[0.6rem] uppercase tracking-[0.14em] text-olive-deep sm:text-[0.68rem] sm:tracking-[0.16em]">{p.categoryName}</p>
          <h3 className="mt-1 font-display text-[0.85rem] font-medium leading-snug sm:mt-1.5 sm:text-xl">
            <Link to={`/product/${p.slug}`}>{p.name}</Link>
          </h3>
          <div className="mt-1 font-serif text-base font-semibold sm:mt-2 sm:text-2xl">
            {inr(p.displayPrice)}
            {p.oldPrice && (
              <span className="ml-1.5 text-xs font-normal text-warmgray line-through sm:ml-2 sm:text-base">{inr(p.oldPrice)}</span>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:mt-4 sm:gap-2">
            <button
              onClick={addToCart}
              disabled={out}
              className="flex items-center justify-center gap-1 rounded-full border-2 border-blush-300 bg-white py-2 text-[0.66rem] font-semibold uppercase tracking-[0.06em] text-blush-700 transition-colors hover:bg-blush-50 disabled:opacity-40 sm:gap-1.5 sm:py-2.5 sm:text-[0.74rem] sm:tracking-[0.1em]"
            >
              <FiShoppingBag size={13} className="hidden shrink-0 sm:block" />
              <span className="sm:hidden">{out ? "Sold" : "Add"}</span>
              <span className="hidden sm:inline">{out ? "Sold out" : "Add to Cart"}</span>
            </button>
            <button
              onClick={buyNow}
              disabled={out}
              className="flex items-center justify-center gap-1 rounded-full bg-blush-500 py-2 text-[0.66rem] font-semibold uppercase tracking-[0.06em] text-white shadow-[0_3px_0_0_#E57FA3] transition-colors hover:bg-blush-600 disabled:opacity-40 sm:gap-1.5 sm:py-2.5 sm:text-[0.74rem] sm:tracking-[0.1em]"
            >
              <FiZap size={13} className="hidden shrink-0 sm:block" />
              Buy Now
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
