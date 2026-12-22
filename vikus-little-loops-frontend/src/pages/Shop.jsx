import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { m as motion } from "framer-motion";
import { FiSearch } from "react-icons/fi";
import ProductCard from "@/components/ui/ProductCard";
import Seo from "@/components/Seo";
import { stagger } from "@/lib/motion";
import { useAllProducts, useCategories } from "@/lib/hooks";
import { CATEGORY_SEO, SHOP_DESCRIPTION, SHOP_TITLE, categoryPath } from "@/lib/seoContent";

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
  const seo = category ? CATEGORY_SEO[category.slug] : null;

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

  const goCategory = (c) => {
    const qs = searchParams.toString();
    navigate((c ? categoryPath(c.slug) : "/shop") + (qs ? `?${qs}` : ""));
  };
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

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      {category ? (
        <Seo
          title={seo?.title || `Handmade Crochet ${category.name}`}
          description={seo?.intro || SHOP_DESCRIPTION}
          url={categoryPath(category.slug)}
        />
      ) : (
        <Seo title={SHOP_TITLE} description={SHOP_DESCRIPTION} url="/shop" noindex={unknownCategory} />
      )}
      <header className="mb-8 text-center sm:mb-12">
        <span className="text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep">
          {category ? "Handmade Crochet" : "The Boutique"}
        </span>
        <h1 className="heading-display mt-3 text-[clamp(2rem,5vw,3.4rem)]">
          {category ? seo?.h1 || category.name : unknownCategory ? "Category not found" : "Shop All Handmade Crochet"}
        </h1>
        {category && seo?.intro && (
          <p className="mx-auto mt-4 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">{seo.intro}</p>
        )}
        {!slug && (
          <p className="mx-auto mt-4 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">
            Handmade crochet gifts, made to order: flower bouquets, gift hampers, phone cases, bags, earrings and more.
          </p>
        )}
      </header>

      {/* Toolbar */}
      <div className="mb-8 flex flex-col gap-4 sm:mb-10">
        <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
          <Chip label="All" active={!slug} onClick={() => goCategory(null)} />
          {categories?.map((c) => (
            <Chip
              key={c.id}
              label={`${c.emoji || ""} ${c.name}`.trim()}
              active={categoryId === String(c.id)}
              onClick={() => goCategory(c)}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <form
            onSubmit={(e) => { e.preventDefault(); }}
            className="flex flex-1 items-center gap-2 rounded-full border border-blush-300/50 bg-white/70 px-4 py-2.5"
          >
            <FiSearch className="shrink-0 text-warmgray" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-warmgray"
            />
          </form>
          <select
            value={sort}
            onChange={(e) => setParam("sort", e.target.value)}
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
          <p className="mt-4 font-serif text-2xl text-ink-soft">Still weaving the magic — check back soon 🧶</p>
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
    </main>
  );
}

function Chip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-[0.78rem] tracking-wide transition-all duration-300 ${
        active
          ? "bg-blush-500 text-white shadow-soft"
          : "border border-blush-300/50 bg-white/60 text-ink-soft hover:bg-white"
      }`}
    >
      {label}
    </button>
  );
}
