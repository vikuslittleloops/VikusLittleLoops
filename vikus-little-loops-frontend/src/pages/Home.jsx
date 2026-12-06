import Hero from "@/components/home/Hero";
import GalleryStrip from "@/components/home/GalleryStrip";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import FeaturedCategories from "@/components/home/FeaturedCategories";
import BestSellers from "@/components/home/BestSellers";
import Testimonials from "@/components/home/Testimonials";
import Newsletter from "@/components/home/Newsletter";
import InstagramFeed from "@/components/home/InstagramFeed";
import Seo from "@/components/Seo";
import { useHomepage } from "@/lib/hooks";

const DEFAULT_MARQUEE = [
  "Handmade in small batches",
  "Free gift wrapping",
  "Natural cotton yarn",
  "Custom orders welcome",
  "Stitched with love",
];

export default function Home() {
  const { data: hp } = useHomepage();
  const items = hp?.marquee?.content?.items?.length ? hp.marquee.content.items : DEFAULT_MARQUEE;

  return (
    <>
      <Seo
        title={null}
        description="Beautiful handmade crochet accessories designed to make every moment memorable. Tulips, sakura charms, hairbands, gift sets & more — handmade with love."
      />
      <Hero />

      {/* Marquee strip */}
      <div className="relative -rotate-1 overflow-hidden whitespace-nowrap border-y-4 border-white bg-gradient-to-r from-blush-300 via-blush-400 to-blush-300 py-3.5 text-white shadow-soft">
        <div className="flex w-max animate-[scrollx_28s_linear_infinite] font-display text-lg font-semibold tracking-wide will-change-transform">
          {[0, 1].map((k) => (
            <span key={k} className="flex items-center" aria-hidden={k === 1}>
              {items.map((t, i) => (
                <span key={i} className="px-6">
                  <b className="mr-1 font-normal text-butter">{["♡", "✿", "✦", "🧶"][i % 4]}</b> {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <GalleryStrip />
      <WhyChooseUs />
      <FeaturedCategories />
      <BestSellers />
      <InstagramFeed />
      <Testimonials />
      <Newsletter />

      <style>{`@keyframes scrollx{to{transform:translateX(-50%)}}`}</style>
    </>
  );
}
