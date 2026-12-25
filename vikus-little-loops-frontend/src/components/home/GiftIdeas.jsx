import Html from "@/components/Html";
import SectionHeading from "@/components/ui/SectionHeading";
import { giftTiles } from "@/content/home";
import { linkTiles } from "@/lib/blocks";
import { useCatalog } from "@/lib/hooks";

export default function GiftIdeas() {
  const { data: products = [] } = useCatalog();
  return (
    <section className="container-lux py-14 sm:py-20">
      <SectionHeading
        kicker="Gift Ideas"
        title="Who Is It For?"
        subtitle="Handmade crochet gifts, sorted by occasion, person and budget."
      />
      <Html html={linkTiles(giftTiles(products))} />
    </section>
  );
}
