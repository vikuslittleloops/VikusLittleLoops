import { m as motion } from "framer-motion";
import { Link } from "react-router-dom";
import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/ui/ProductCard";
import Button from "@/components/ui/Button";
import { homePicks } from "@/content/home";
import { stagger, reveal } from "@/lib/motion";
import { useCatalog } from "@/lib/hooks";
import { season } from "@/lib/season";

export default function Picks() {
  const { data, isLoading } = useCatalog();
  const products = homePicks(data || []);
  const nudge = season();

  return (
    <section className="container-lux pb-14 pt-12 sm:pb-20 sm:pt-16">
      <SectionHeading
        kicker="Viku's Picks"
        title="Crochet Pieces to Start With"
        subtitle="A flower, a bag, a keychain, a cosy muffler. Pick one and we'll make it for you."
      />
      {nudge && (
        <p className="-mt-3 mb-8 text-center sm:-mt-6 sm:mb-10">
          <Link to={nudge.to} className="inline-block rounded-full border-2 border-white bg-blush-100 px-5 py-2.5 font-display text-[0.95rem] font-medium text-blush-700 shadow-soft transition-colors hover:bg-blush-200">
            💌 {nudge.text} →
          </Link>
        </p>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[400px] animate-pulse rounded-xl2 bg-blush-100/60 sm:h-[570px]" />
          ))}
        </div>
      ) : !products.length ? (
        <p className="text-center font-serif text-xl text-ink-soft">New pieces are on their way. 🧶</p>
      ) : (
        <motion.div variants={stagger} {...reveal} viewport={{ once: true, amount: 0.05 }} className="grid grid-cols-2 gap-3 sm:gap-8 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </motion.div>
      )}

      <div className="mt-10 text-center sm:mt-14">
        <Button to="/shop" variant="ghost">See All {data?.length || ""} Pieces</Button>
      </div>
    </section>
  );
}
