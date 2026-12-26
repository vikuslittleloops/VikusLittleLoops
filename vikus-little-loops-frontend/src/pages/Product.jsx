import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { m as motion } from "framer-motion";
import { FiHeart } from "react-icons/fi";
import Button from "@/components/ui/Button";
import Html from "@/components/Html";
import ProductCard from "@/components/ui/ProductCard";
import { fadeUp, stagger } from "@/lib/motion";
import { useCatalog, useProduct } from "@/lib/hooks";
import { gallery, inr, photo, productView } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";
import { pushRecentlyViewed } from "@/lib/recentlyViewed";
import Reviews from "@/components/product/Reviews";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import Seo from "@/components/Seo";
import { INSTAGRAM_DM_URL } from "@/lib/instagram";
import { aboutHtml, factsHtml, moreLinksHtml, relatedPieces } from "@/lib/productInfo";
import { season } from "@/lib/season";
import { categoryPath, crochetName, productDescription, productTitle } from "@/lib/seoContent";
import { track } from "@/lib/analytics";

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, error } = useProduct(slug);
  const { data: catalog = [] } = useCatalog();
  const optionId = useSearchParams()[0].get("option"); // links from Google name the exact option
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const { toast } = useToast();

  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [nudge, setNudge] = useState(false);

  // A new product page starts with no option chosen.
  useEffect(() => {
    setSelectedVariant(null);
    setNudge(false);
    setActiveImg(0);
  }, [slug]);

  useEffect(() => {
    const v = optionId && data?.variants?.find((x) => String(x.id) === optionId);
    if (v) setSelectedVariant(v);
  }, [data?.id, optionId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Choosing an option shows its photo; the small photos still work after that.
  const shots = gallery(data);
  useEffect(() => {
    const i = shots.indexOf(photo(selectedVariant?.image_url, 800));
    if (i >= 0) setActiveImg(i);
  }, [selectedVariant?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track recently viewed (and tell Analytics) once the product loads.
  useEffect(() => {
    if (!data) return;
    pushRecentlyViewed(data);
    const price = Number(data.price) || 0;
    track("view_item", {
      currency: "INR",
      value: price,
      items: [{ item_id: String(data.id), item_name: data.name, item_category: data.category?.name, item_brand: "Viku's Little Loops", price }],
    });
  }, [data?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Page-shaped placeholder while the product loads (no layout jump).
  if (isLoading)
    return (
      <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36" aria-busy="true" aria-label="Loading product">
        <div className="h-4 w-48 animate-pulse rounded-full bg-blush-100/70" />
        <div className="mt-6 grid gap-12 lg:grid-cols-2">
          <div className="w-full animate-pulse rounded-xl3 bg-blush-100/60 lg:max-w-[520px]" style={{ aspectRatio: "4/5" }} />
          <div className="space-y-4">
            <div className="h-10 w-3/4 animate-pulse rounded-2xl bg-blush-100/70" />
            <div className="h-7 w-32 animate-pulse rounded-full bg-blush-100/70" />
            <div className="h-4 w-full animate-pulse rounded-full bg-blush-100/50" />
            <div className="h-4 w-5/6 animate-pulse rounded-full bg-blush-100/50" />
            <div className="h-14 w-64 animate-pulse rounded-full bg-blush-100/70" />
          </div>
        </div>
      </main>
    );

  // Only a real "not found" is hidden from search engines, not a slow server.
  const missing = error?.response?.status === 404;
  if (!data || missing)
    return (
      <main className="container-lux grid min-h-[60vh] place-items-center pt-36 text-center">
        {missing && <Seo title="Piece not found" noindex />}
        <div>
          <p className="text-6xl">🧶</p>
          <p className="mt-4 font-serif text-2xl text-ink-soft">
            {missing ? "We couldn't find that piece." : "We couldn't load this piece just now. Please refresh in a minute."}
          </p>
          <div className="mt-6"><Button to="/shop">Back to Shop</Button></div>
        </div>
      </main>
    );

  // Hidden pieces (e.g. from Instagram, price not set yet) can't be bought here yet.
  if (data.is_published === false)
    return (
      <main className="container-lux grid min-h-[60vh] place-items-center pt-36 text-center">
        <Seo title={data.name} noindex />
        <div>
          <p className="text-6xl">🧶</p>
          <p className="mt-4 font-display text-3xl font-bold text-ink">{data.name}</p>
          <p className="mx-auto mt-3 max-w-md font-serif text-xl text-ink-soft">
            Coming to the shop very soon! Until then, message us on Instagram to order this piece. ♡
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full bg-blush-400 px-7 py-3.5 font-display font-semibold text-white shadow-squish">💌 DM to order</a>
            <Button to="/shop" variant="ghost">Back to Shop</Button>
          </div>
        </div>
      </main>
    );

  const p = productView(data);
  const out = p.stock === 0;
  const related = relatedPieces(data, catalog);
  const seasonal = season();

  const productVariants = (data.variants || []).filter((v) => v.variant_name);

  // Products sold in options (size, flower count, ...): the shopper must pick
  // one, and each option can carry its own price. All options of a product
  // share one label, stored on each option as color_label (e.g. "Size").
  const hasOptions = productVariants.length > 0;
  const labels = [...new Set(productVariants.map((v) => v.color_label).filter(Boolean))];
  const optionLabel = labels.length === 1 ? labels[0] : "Option";
  const showChipLabel = labels.length > 1;
  const discount = Number(data.discount_percent || 0);
  const optionPrice = (v) =>
    v?.price_override != null
      ? Math.round(Number(v.price_override) * (100 - discount)) / 100
      : p.displayPrice;
  const fromPrice = hasOptions ? Math.min(...productVariants.map(optionPrice)) : p.displayPrice;
  const needsOption = hasOptions && !selectedVariant;
  const effectivePrice = selectedVariant ? optionPrice(selectedVariant) : fromPrice;

  const activeShot = shots[activeImg] || shots[0];

  const mini = {
    product_id: p.id,
    slug: p.slug,
    name: p.name,
    image: photo(selectedVariant?.image_url) || p.image,
    emoji: p.emoji,
    price: effectivePrice,
    stock: p.stock,
    ...(selectedVariant && {
      variant_id: selectedVariant.id,
      variant_name: selectedVariant.variant_name,
      option_label: optionLabel,
    }),
  };

  // Returns false (and points the shopper at the picker) when an option is needed.
  const addToCart = (show = true) => {
    if (out) return false;
    if (needsOption) {
      setNudge(true);
      toast(`Please choose a ${optionLabel.toLowerCase()} first`);
      document.getElementById("option-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    add(mini, qty, show);
    return true;
  };

  const toggleWish = () => {
    toggle(mini);
    toast(has(p.id) ? "Removed from wishlist" : "Saved to wishlist", "wish");
  };

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      <Seo
        title={productTitle(data)}
        description={productDescription(data, fromPrice)}
        url={`/product/${data.slug}`}
        image={p.imageBig}
        type="product"
      />
      <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
        <Link to="/" className="hover:text-blush-600">Home</Link>
        <span className="mx-1.5 text-warmgray">/</span>
        <Link to="/shop" className="hover:text-blush-600">Shop</Link>
        {data.category?.slug && (
          <>
            <span className="mx-1.5 text-warmgray">/</span>
            <Link to={categoryPath(data.category.slug)} className="hover:text-blush-600">{data.category.name}</Link>
          </>
        )}
        <span className="mx-1.5 text-warmgray">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        {/* Gallery: small photos below on phones, beside the big one on wide screens */}
        <div className={shots.length > 1 ? "flex min-w-0 flex-col gap-4 lg:flex-row-reverse" : "min-w-0"}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className={`relative w-full overflow-hidden rounded-xl3 bg-gradient-to-br ${p.gradient} shadow-soft ${shots.length > 1 ? "lg:min-w-0 lg:flex-1" : "lg:max-w-[520px]"}`}
            style={{ aspectRatio: "4/5" }}
          >
            {activeShot ? (
              <img src={activeShot} alt={`Handmade crochet ${p.name}${selectedVariant ? ` — ${selectedVariant.variant_name}` : ""}`} fetchPriority="high" className="h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-[9rem]">{p.emoji}</span>
            )}
          </motion.div>
          {shots.length > 1 && (
            <div className="relative lg:w-20 lg:shrink-0">
              <div className="flex [scrollbar-width:thin] gap-3 overflow-x-auto lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto">
                {gallery(data, 480).map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    aria-pressed={shots[i] === activeShot}
                    className={`aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border-2 transition lg:w-full ${
                      shots[i] === activeShot ? "border-blush-500" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={src} alt={`${p.name} — photo ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Details */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="lg:row-span-2">
          <motion.p variants={fadeUp} className="text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep">
            {p.categoryName}
          </motion.p>
          <motion.h1 variants={fadeUp} className="heading-display mt-2 text-[clamp(1.9rem,4vw,3rem)] leading-tight">
            {crochetName(p.name)}
          </motion.h1>

          <motion.div variants={fadeUp} className="mt-4 font-serif text-3xl font-semibold">
            {needsOption && <span className="mr-2 text-lg font-normal text-ink-soft">From</span>}
            {inr(effectivePrice)}
            {p.oldPrice && !hasOptions && <span className="ml-3 text-xl font-normal text-warmgray line-through">{inr(p.oldPrice)}</span>}
          </motion.div>

          <motion.p variants={fadeUp} className="mt-3 text-sm">
            {out ? (
              <span className="text-blush-700">Currently sold out</span>
            ) : p.stock <= 3 ? (
              <span className="text-blush-700">Only {p.stock} left</span>
            ) : (
              <span className="text-olive-deep">✓ Taking orders now, made just for you</span>
            )}
          </motion.p>

          {data.short_description && (
            <motion.p variants={fadeUp} className="mt-4 max-w-md font-serif text-lg text-ink-soft">
              {data.short_description}
            </motion.p>
          )}

          {/* Options (size, flower count, ...) */}
          {hasOptions && (
            <motion.div variants={fadeUp} id="option-picker" className="mt-6">
              <p className="mb-3 text-[0.72rem] uppercase tracking-[0.18em] text-ink-soft">
                {optionLabel}
                {selectedVariant ? (
                  <span className="ml-2 normal-case tracking-normal text-ink">: {selectedVariant.variant_name}</span>
                ) : (
                  <span className={`ml-2 normal-case tracking-normal ${nudge ? "font-semibold text-blush-700" : "text-ink-soft"}`}>
                    — please choose one
                  </span>
                )}
              </p>
              <div className={`flex flex-wrap gap-2 rounded-2xl transition ${nudge && needsOption ? "ring-2 ring-blush-400 ring-offset-4 ring-offset-cream" : ""}`}>
                {productVariants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { setSelectedVariant(v); setNudge(false); }}
                      className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition-all duration-200 ${
                        active
                          ? "border-blush-500 bg-blush-500/10 font-medium text-blush-700 shadow-glow"
                          : "border-blush-200/60 bg-white/60 text-ink hover:border-blush-400 hover:bg-white"
                      }`}
                    >
                      {v.image_url && (
                        <img src={photo(v.image_url)} alt="" loading="lazy" decoding="async"  className="h-6 w-6 rounded-full border border-blush-200/60 object-cover" />
                      )}
                      <span>{v.variant_name}</span>
                      {showChipLabel && v.color_label && (
                        <span className="text-xs text-ink-soft opacity-70">· {v.color_label}</span>
                      )}
                      <span className={`text-xs ${active ? "text-blush-700" : "text-ink-soft"}`}>{inr(optionPrice(v))}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
          {/* Quantity */}
          <motion.div variants={fadeUp} className="mt-7 flex items-center gap-4">
            <div className="flex items-center rounded-full border border-blush-300/60 bg-white/60">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-12 w-12 items-center justify-center text-lg">−</button>
              <span className="w-8 text-center">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="flex h-12 w-12 items-center justify-center text-lg">+</button>
            </div>
            <span className="font-serif text-lg text-ink-soft">{inr(effectivePrice * qty)}</span>
          </motion.div>

          {/* CTA */}
          <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => addToCart()} className={`flex-1 justify-center whitespace-nowrap max-sm:px-4 sm:flex-none ${out ? "pointer-events-none opacity-50" : ""}`}>
              {out ? "Sold Out" : "Add to Cart"}
            </Button>
            <button
              onClick={() => { if (addToCart(false)) navigate("/checkout"); }}
              disabled={out}
              className="flex-1 rounded-full border border-blush-300/60 bg-white/60 px-5 py-4 text-[0.84rem] uppercase tracking-[0.12em] text-ink transition hover:bg-white disabled:opacity-50 sm:flex-none sm:px-7"
            >
              Buy Now
            </button>
            <button onClick={toggleWish} aria-label="Save to wishlist" className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-blush-300/60 bg-white/60 text-ink-soft transition-colors hover:text-blush-600">
              <FiHeart className={has(p.id) ? "fill-blush-500 text-blush-500" : ""} size={20} />
            </button>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-7 border-t border-blush-200/50 pt-6">
            <Html html={factsHtml(data, effectivePrice)} />
            {seasonal && !out && (
              <Link to={seasonal.to} className="mt-5 inline-block rounded-2xl bg-blush-100 px-4 py-2.5 text-sm font-semibold text-blush-700 hover:bg-blush-200">💌 {seasonal.text}</Link>
            )}
          </motion.div>
        </motion.div>

        {/* Under the photos on large screens, after the details on phones */}
        <Html html={aboutHtml(data, catalog)} className="lg:col-start-1" />
      </div>

      {related.length > 0 && (
        <section className="mt-16 sm:mt-24">
          <h2 className="heading-display mb-8 text-center text-[clamp(1.8rem,4vw,2.6rem)] sm:mb-10">You May Also Love</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-4">
            {related.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
          <Html html={moreLinksHtml(data, fromPrice)} />
        </section>
      )}

      <Reviews productId={data.id} />

      <RecentlyViewed excludeId={data.id} />
    </main>
  );
}
