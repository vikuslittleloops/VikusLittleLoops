import { useMemo } from "react";
import { useParams } from "react-router-dom";
import Html, { Blocks } from "@/components/Html";
import Seo from "@/components/Seo";
import ProductCard from "@/components/ui/ProductCard";
import { COLLECTIONS, GIFT_HUB, collectionGroups } from "@/content/collections";
import { categoryTiles, giftTiles } from "@/content/home";
import { linkTiles, pageHeader } from "@/lib/blocks";
import { useCatalog, useCategories } from "@/lib/hooks";
import { GIFTS, giftPath } from "@/lib/seoContent";
import NotFound from "./NotFound";

const PAGE = "container-lux pb-16 pt-28 sm:pb-28 sm:pt-36";
const H2 = "heading-display mb-8 mt-16 text-center text-[clamp(1.6rem,4vw,2.4rem)]";

// "Gift Ideas" (/collections) and each gift page (/collections/<slug>).
// scripts/prerender.mjs writes the same pages for search engines.
export default function Collections() {
  const { slug } = useParams();
  const { data: products = [] } = useCatalog();
  if (!slug) return <Hub products={products} />;
  const collection = COLLECTIONS.find((c) => c.slug === slug);
  return collection ? <GiftPage key={slug} c={collection} products={products} /> : <NotFound />;
}

function Hub({ products }) {
  const { data: categories = [] } = useCategories();
  return (
    <main className={PAGE}>
      <Seo title={GIFT_HUB.title} description={GIFT_HUB.description} url="/collections" />
      <Html html={pageHeader({ ...GIFT_HUB, trail: [["Home", "/"], ["Gift ideas", "/collections"]] })} />
      <Html html={linkTiles(giftTiles(products))} />
      <h2 className={H2}>Or shop by type</h2>
      <Html html={linkTiles(categoryTiles(categories, products))} />
      <Blocks blocks={GIFT_HUB.blocks} faqs={GIFT_HUB.faqs} className="mx-auto mt-16 max-w-3xl" />
    </main>
  );
}

function GiftPage({ c, products }) {
  const groups = useMemo(() => collectionGroups(c, products), [c, products]);
  const name = GIFTS.find((g) => g.slug === c.slug).name;
  return (
    <main className={PAGE}>
      <Seo title={c.title} description={c.intro} image={c.share} url={giftPath(c.slug)} />
      <Html html={pageHeader({ trail: [["Home", "/"], ["Gift ideas", "/collections"], [name, ""]], eyebrow: "Handmade crochet", h1: c.h1, intro: c.intro })} />
      {groups.map((g, i) => (
        <section key={g.title || i} className={i ? "mt-14" : ""}>
          {g.title && <h2 className="heading-display mb-5 text-[clamp(1.35rem,3.4vw,1.9rem)] sm:mb-7">{g.title}</h2>}
          <div className="grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4">
            {g.products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}
      <Blocks blocks={c.blocks} faqs={c.faqs} className="mx-auto mt-16 max-w-3xl sm:mt-20" />
      <h2 className={H2}>More gift ideas</h2>
      <Html html={linkTiles(giftTiles(products, c.slug))} />
    </main>
  );
}
