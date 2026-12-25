import Html from "@/components/Html";
import SectionHeading from "@/components/ui/SectionHeading";
import { categoryTiles } from "@/content/home";
import { linkTiles } from "@/lib/blocks";
import { useCatalog, useCategories } from "@/lib/hooks";

export default function FeaturedCategories() {
  const { data: categories = [] } = useCategories();
  const { data: products = [] } = useCatalog();
  const tiles = categoryTiles(categories, products);
  if (!tiles.length) return null;

  return (
    <section id="categories" className="container-lux py-14 sm:py-20">
      <SectionHeading
        kicker="Shop by Type"
        title="Find Your Little Loop"
        subtitle="Every piece is crocheted by hand after you order it."
      />
      <Html html={linkTiles(tiles, "grid-cols-2 md:grid-cols-5")} />
    </section>
  );
}
