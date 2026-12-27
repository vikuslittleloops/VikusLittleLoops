import { m as motion } from "framer-motion";
import ProductCard from "@/components/ui/ProductCard";
import { useCatalog } from "@/lib/hooks";
import { stagger, reveal } from "@/lib/motion";
import { recentlyViewed } from "@/lib/recentlyViewed";

export default function RecentlyViewed({ excludeId }) {
  // Looked up in the catalogue: today's prices and sizes, and nothing that has left the shop.
  const { data: catalog = [] } = useCatalog();
  const items = recentlyViewed().filter((id) => id !== excludeId).map((id) => catalog.find((p) => p.id === id)).filter(Boolean);
  if (items.length === 0) return null;

  return (
    <section className="mt-24">
      <h2 className="heading-display mb-10 text-center text-[clamp(1.8rem,4vw,2.6rem)]">Recently Viewed</h2>
      <motion.div variants={stagger} {...reveal} className="grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-4">
        {items.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </motion.div>
    </section>
  );
}
