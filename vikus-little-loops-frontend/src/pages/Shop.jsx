import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { m as motion } from "framer-motion";
import { FiSearch } from "react-icons/fi";
import ProductCard from "@/components/ui/ProductCard";
import Seo from "@/components/Seo";
import { stagger } from "@/lib/motion";
import { useAllProducts, useCategories } from "@/lib/hooks";
import { CATEGORY_SEO, SHOP_DESCRIPTION, SHOP_INTRO, SHOP_TITLE, categoryPath } from "@/lib/seoContent";

const ShopGuide = lazy(() => import("@/components/ShopGuide"));

const SORTS = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["best_selling", "Best Selling"],
  ["price_asc", "Price: Low → High"],
  ["price_desc", "Price: High → Low"],
];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { slug } = useParams(); // set on /category/:slug pages

  const sort = searchParams.get("sort") || "featured";
  const { data: categories } = useCategories();
  const category = slug ? categories?.find((c) => c.slug === slug) : null;
  const categoryId = category ? String(category.id) : "";
  const unknownCategory = Boolean(slug && categories && !category);
  const waitingForCategory = Boolean(slug && !categories);
  // Known from the address alone, so the tags are right while categories load.
  const onCategory = Boolean(slug && !unknownCategory);
  const seo = onCategory ? CATEGORY_SEO[slug] : null;
  const categoryName = seo?.h1 || (category ? category.name : "Handmade Crochet");

  // Old links (/shop?category=3) move to the category's own page.
  const legacyId = searchParams.get("category");
  useEffect(() => {
    if (!legacyId || !categories) return;
    const c = categories.find((x) => String(x.id) === legacyId);
    const next = new URLSearchParams(searchParams);
    next.delete("category");
    const qs = next.toString();
    navigate((c ? categoryPath(c.slug) : "/shop") + (qs ? `?${qs}` : ""), { replace: true });
  }, [legacyId, categories]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data, isLoading: loadingProducts, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useAllProducts({
    page_size: 24,
    sort,
    ...(categoryId ? { category_id: Number(categoryId) } : {}),
    ...(search ? { search } : {}),
  });
  const isLoading = loadingProducts || waitingForCategory;
  const products = unknownCategory ? [] : data?.pages.flatMap((pg) => pg.items) || [];
  const total = data?.pages[0]?.total ?? 0;

  // Load the next batch automatically when the user nears the bottom.
  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage(); },
      { rootMargin: "600px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, products.length]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  // An older menu link; gift ideas have their own page now.
  if (searchParams.get("view") === "collections") return <Navigate to="/collections" replace />;

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      {onCategory ? (
        <Seo title={seo?.title || categoryName} description={seo?.intro || SHOP_DESCRIPTION} url={categoryPath(slug)} />
      ) : (
        <Seo title={SHOP_TITLE} description={SHOP_DESCRIPTION} url="/shop" noindex={unknownCategory} />
      )}
      <header className="mb-6 text-center sm:mb-10">
        <span className="text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep">
          {onCategory ? "Handmade Crochet" : "The Boutique"}
        </span>
        <h1 className="heading-display mt-3 text-[clamp(2rem,5vw,3.4rem)] leading-tight">
          {onCategory ? categoryName : unknownCategory ? "Category not found" : "Shop All Handmade Crochet"}
        </h1>
        {(seo?.intro || !slug) && (
          <p className="mx-auto mt-3 max-w-2xl font-serif text-base leading-relaxed text-ink-soft sm:mt-4 sm:text-lg">{seo?.intro || SHOP_INTRO}</p>
        )}
      </header>

      {/* Toolbar */}
      <div className="mb-6 flex flex-col gap-3 sm:mb-10 sm:gap-4">
        <Chips categories={categories} slug={slug} qs={sort === "featured" ? "" : `?sort=${sort}`} />
        <div className="flex items-center gap-3">
          <form
            onSubmit={(e) => { e.preventDefault(); }}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-blush-300/50 bg-white/70 px-4 py-2.5"
          >
            <FiSearch className="shrink-0 text-warmgray" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              aria-label="Search pieces"
              className="w-full bg-transparent text-sm outline-none placeholder:text-warmgray"
            />
          </form>
          <select
            value={sort}
            onChange={(e) => setParam("sort", e.target.value)}
            aria-label="Sort pieces"
            className="rounded-full border border-blush-300/50 bg-white/70 px-3 py-2.5 text-sm outline-none sm:px-4"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {isError && !data ? (
        <div className="py-24 text-center font-serif text-xl text-ink-soft">
          We couldn't load the shop just now. Please refresh in a minute. 🧶
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[260px] animate-pulse rounded-xl2 bg-blush-100/60 sm:h-[420px]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-2xl tracking-widest text-blush-400">. ݁₊ ⊹ . ݁ ⟡ ݁ . ⊹ ₊ ݁.</p>
          <p className="mt-4 font-serif text-2xl text-ink-soft">
            {search ? <>Nothing called “{search}” yet. <Link to="/custom-order" className="font-semibold text-blush-700 underline underline-offset-4">Ask us to make it</Link> 🧶</> : "Still weaving the magic — check back soon 🧶"}
          </p>
        </div>
      ) : (
        <motion.div
          key={categoryId + sort + search}
          variants={stagger}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4"
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </motion.div>
      )}

      {products.length > 0 && (
        <div ref={sentinel} className="mt-10 flex flex-col items-center gap-3 sm:mt-14">
          <p className="text-sm text-warmgray">
            Showing {products.length} of {total} pieces
          </p>
          {hasNextPage && (
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="rounded-full border-[1.5px] border-blush-400 bg-white px-7 py-2.5 text-sm font-semibold text-blush-700 transition-colors hover:bg-blush-50 disabled:opacity-60"
            >
              {isFetchingNextPage ? "Loading more…" : "Show more"}
            </button>
          )}
        </div>
      )}

      {!search && !unknownCategory && (
        <Suspense fallback={null}><ShopGuide slug={slug} /></Suspense>
      )}
    </main>
  );
}

// One line that slides sideways on phones, so the products start higher up.
function Chips({ categories, slug, qs }) {
  const row = useRef(null);
  useEffect(() => {
    const active = row.current?.querySelector('[aria-current="page"]');
    if (!active) return;
    const a = active.getBoundingClientRect();
    const r = row.current.getBoundingClientRect();
    row.current.scrollLeft += a.left - r.left - (r.width - a.width) / 2;
  }, [slug, categories]);

  const chip = (to, label, active) => (
    <Link
      key={to}
      to={to + qs}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[0.78rem] tracking-wide transition-all duration-300 ${
        active
          ? "bg-blush-500 text-white shadow-soft"
          : "border border-blush-300/50 bg-white/60 text-ink-soft hover:bg-white"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav ref={row} aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
      {chip("/shop", "All", !slug)}
      {categories?.map((c) => chip(categoryPath(c.slug), `${c.emoji || ""} ${c.name}`.trim(), c.slug === slug))}
    </nav>
  );
}
