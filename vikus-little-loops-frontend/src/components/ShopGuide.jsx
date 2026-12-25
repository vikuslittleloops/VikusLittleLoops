import Html, { Blocks } from "@/components/Html";
import { CATEGORY_CONTENT } from "@/content/categories";
import { giftTiles, guideTiles } from "@/content/home";
import { linkTiles } from "@/lib/blocks";
import { useCatalog } from "@/lib/hooks";

const H2 = "heading-display mb-8 mt-16 text-center text-[clamp(1.6rem,4vw,2.4rem)]";

/** Below the products: a buying guide on category pages, gift ideas and guides on /shop. */
export default function ShopGuide({ slug }) {
  const { data: products = [] } = useCatalog();
  const guide = CATEGORY_CONTENT[slug];
  if (guide) return <Blocks blocks={guide.blocks} faqs={guide.faqs} className="mx-auto mt-16 max-w-3xl sm:mt-20" />;
  if (slug) return null;
  return (
    <>
      <h2 className={H2}>Shop by occasion, person or budget</h2>
      <Html html={linkTiles(giftTiles(products))} />
      <h2 className={H2}>Good to know before you buy</h2>
      <Html html={linkTiles(guideTiles(products), "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")} />
    </>
  );
}
