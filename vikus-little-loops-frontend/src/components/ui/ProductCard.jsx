import { m as motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { FiHeart, FiEye, FiShoppingBag } from "react-icons/fi";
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
  // Sold in options (size, flower count, ...): the shopper picks one on the product page.
  const options = (product.variants || []).filter((v) => v.variant_name);
  const hasOptions = options.length > 0;
  const labels = [...new Set(options.map((v) => v.color_label).filter(Boolean))];
  const optionLabel = (labels.length === 1 ? labels[0] : "option").toLowerCase();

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
    if (hasOptions) return navigate(`/product/${p.slug}`);
    add(mini);
  };

  const buyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (out) return;
    if (hasOptions) return navigate(`/product/${p.slug}`);
    add(mini, 1, false);
    navigate("/checkout");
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
    <div className="h-full rounded-xl2 border-[3px] border-white bg-white shadow-[0_6px_0_0_#FFC9DC] ring-1 ring-blush-200 transition-shadow duration-300 hover:shadow-[0_10px_0_0_#FFAECA]">
      <motion.div
        variants={fadeUp}
        whileHover={{ y: -8, rotate: -1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        className="group relative flex h-full flex-col overflow-hidden rounded-[24px] bg-ivory"
      >
        <Link to={`/product/${p.slug}`} className="block">
          {/* Image frame: the same upright 4:5 everywhere, like the photos */}
          <div
            className={`relative m-2 overflow-hidden rounded-[20px] bg-gradient-to-br ${p.gradient}`}
            style={{ aspectRatio: "4/5" }}
          >
            {p.image ? (
              <img
                src={p.image}
                alt={`Handmade crochet ${p.name}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-[1100ms] ease-lux group-hover:scale-105"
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

        <div className="flex flex-1 flex-col px-3 pb-3.5 pt-2 sm:px-5 sm:pb-5 sm:pt-3">
          <p className="text-[0.6rem] uppercase tracking-[0.14em] text-olive-deep sm:text-[0.68rem] sm:tracking-[0.16em]">{p.categoryName}</p>
          <h3 className="mt-1 font-display text-[0.85rem] font-medium leading-snug sm:mt-1.5 sm:text-xl">
            <Link to={`/product/${p.slug}`}>{p.name}</Link>
          </h3>
          <div className="mt-1 font-serif text-base font-semibold sm:mt-2 sm:text-2xl">
            {hasOptions && <span className="mr-1 text-xs font-normal text-ink-soft sm:text-sm">From</span>}
            {inr(p.displayPrice)}
            {p.oldPrice && !hasOptions && (
              <span className="ml-1.5 text-xs font-normal text-warmgray line-through sm:ml-2 sm:text-base">{inr(p.oldPrice)}</span>
            )}
          </div>

          <div className="mt-auto flex flex-col gap-2 pt-3 sm:gap-2.5 sm:pt-4">
            <button
              onClick={addToCart}
              disabled={out}
              className="flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-blush-400 bg-white text-[0.78rem] font-semibold text-blush-700 transition-all duration-200 hover:border-blush-500 hover:bg-blush-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blush-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:text-sm"
            >
              <FiShoppingBag size={15} className="shrink-0" />
              {out ? "Sold out" : hasOptions ? `Choose ${optionLabel}` : "Add to cart"}
            </button>
            {!out && (
              <button
                onClick={buyNow}
                className="flex h-9 w-full items-center justify-center whitespace-nowrap rounded-full bg-blush-500 text-[0.78rem] font-semibold text-white shadow-[0_4px_12px_-4px_rgba(230,90,138,0.6)] transition-all duration-200 hover:bg-blush-600 hover:shadow-[0_6px_16px_-4px_rgba(230,90,138,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blush-300 focus-visible:ring-offset-2 active:scale-[0.98] sm:h-11 sm:text-sm"
              >
                Buy it now
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
