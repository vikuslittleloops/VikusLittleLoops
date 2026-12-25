import { useParams } from "react-router-dom";
import Html, { Blocks } from "@/components/Html";
import Seo from "@/components/Seo";
import { GUIDE_CONTENT, GUIDE_HUB, guideDate } from "@/content/guides";
import { giftTiles, guideTiles } from "@/content/home";
import { linkTiles, pageHeader } from "@/lib/blocks";
import { useCatalog } from "@/lib/hooks";
import { GUIDES, guidePath } from "@/lib/seoContent";
import NotFound from "./NotFound";

const PAGE = "container-lux pb-16 pt-28 sm:pb-28 sm:pt-36";
const H2 = "heading-display mb-8 mt-16 text-center text-[clamp(1.6rem,4vw,2.4rem)]";

// Crochet guides (/guides) and each article (/guides/<slug>).
// scripts/prerender.mjs writes the same pages for search engines.
export default function Guides() {
  const { slug } = useParams();
  const { data: products = [] } = useCatalog();

  if (!slug)
    return (
      <main className={PAGE}>
        <Seo title={GUIDE_HUB.title} description={GUIDE_HUB.description} url="/guides" />
        <Html html={pageHeader({ ...GUIDE_HUB, trail: [["Home", "/"], ["Guides", "/guides"]] })} />
        <Html html={linkTiles(guideTiles(products), "grid-cols-2 lg:grid-cols-3")} />
        <h2 className={H2}>Looking for a gift?</h2>
        <Html html={linkTiles(giftTiles(products))} />
      </main>
    );

  const g = GUIDE_CONTENT[slug];
  if (!g) return <NotFound />;
  const name = GUIDES.find((x) => x.slug === slug).name;
  return (
    <main className={PAGE}>
      <Seo title={g.title} description={g.description} url={guidePath(slug)} type="article" />
      <article key={slug}>
        <Html html={pageHeader({ trail: [["Home", "/"], ["Guides", "/guides"], [name, ""]], eyebrow: "Crochet guide", h1: g.h1, note: guideDate(g) })} />
        <Blocks blocks={g.blocks} faqs={g.faqs} />
      </article>
      <h2 className={H2}>More crochet guides</h2>
      <Html html={linkTiles(guideTiles(products, slug), "grid-cols-2 lg:grid-cols-4")} />
    </main>
  );
}
