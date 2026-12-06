import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Slideshow from "@/components/ui/Slideshow";
import Mascot from "@/components/ui/Mascot";
import { INSTAGRAM_URL } from "@/lib/instagram";
import { easeLux } from "@/lib/motion";
import { useHomepage } from "@/lib/hooks";

const florals = [
  { e: "🧶", c: "left-[7%] top-[18%] text-4xl" },
  { e: "🌷", c: "right-[9%] top-[20%] text-5xl" },
  { e: "🎀", c: "left-[12%] bottom-[20%] text-4xl" },
  { e: "🌸", c: "right-[13%] bottom-[24%] text-4xl" },
  { e: "☁️", c: "left-[3%] top-[46%] text-4xl" },
  { e: "🍓", c: "right-[5%] top-[52%] text-3xl" },
];

// Tiny twinkling sparkles & hearts sprinkled around the hero
const sparkles = [
  { e: "✦", c: "left-[22%] top-[14%] text-butter text-2xl", d: "0s" },
  { e: "♡", c: "right-[24%] top-[12%] text-blush-300 text-3xl", d: "-1s" },
  { e: "✦", c: "left-[18%] bottom-[34%] text-blush-300 text-xl", d: "-.6s" },
  { e: "♡", c: "right-[20%] bottom-[16%] text-lavender text-2xl", d: "-1.6s" },
  { e: "✧", c: "left-[30%] bottom-[10%] text-olive text-2xl", d: "-2s" },
  { e: "✦", c: "right-[30%] top-[34%] text-peach text-xl", d: "-.3s" },
];

// Letter-by-letter reveal helper
function SplitText({ text, className = "", delay = 0 }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((word, wi) => (
        <span key={wi} className="inline-block overflow-hidden px-[0.06em] pb-[0.08em] align-top">
          {[...word].map((ch, ci) => (
            <motion.span
              key={ci}
              className="inline-block"
              initial={{ y: "110%", opacity: 0, rotate: 8 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ duration: 1, ease: easeLux, delay: delay + (wi * 0.08 + ci * 0.03) }}
            >
              {ch}
            </motion.span>
          ))}
          {wi < text.split(" ").length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

export default function Hero() {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const { data: hp } = useHomepage();
  const hero = hp?.hero || {};
  const hc = hero.content || {};
  const eyebrow = hc.eyebrow || "Handmade Luxury · Crochet Atelier";
  const titleLine = hero.title || "Handcrafted with love.";
  const titleAccent = hc.title_accent || "Delivered with Charm";
  const subtitle =
    hero.subtitle ||
    "Discover cozy, one-of-a-kind crochet creations stitched just for you. From my hands to your home, every package is thoughtfully crafted to brighten your day and beautifully packaged for an exceptional unboxing experience.";
  const ctaPrimary = hc.cta_primary || "Shop Our Creations";
  const ctaSecondary = hc.cta_secondary || "Explore the Collection";
  const slides = hp?.hero_slideshow?.content?.photos || [];

  useEffect(() => {
    const onMove = (e) =>
      setMouse({ x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <header className="relative grid min-h-[100svh] place-items-center overflow-hidden px-4 pb-16 pt-24 text-center sm:px-6 sm:pt-32 sm:pb-20">
      {/* Animated blobs */}
      <div className="blob h-[420px] w-[420px] animate-blob bg-[radial-gradient(circle,#FFC9DC,transparent_70%)]" style={{ top: -80, left: -100 }} />
      <div className="blob h-[360px] w-[360px] animate-blob bg-[radial-gradient(circle,#EADFFF,transparent_70%)]" style={{ top: "40%", right: -120, animationDelay: "-6s" }} />
      <div className="blob h-[300px] w-[300px] animate-blob bg-[radial-gradient(circle,#FFF1B8,transparent_70%)]" style={{ bottom: -60, left: "30%", animationDelay: "-12s" }} />

      {sparkles.map((s, i) => (
        <span
          key={`s${i}`}
          aria-hidden="true"
          className={`pointer-events-none absolute hidden animate-twinkle select-none sm:block ${s.c}`}
          style={{ animationDelay: s.d }}
        >
          {s.e}
        </span>
      ))}

      {/* Floating florals with parallax - hidden on small screens to avoid overlap */}
      {florals.map((f, i) => (
        <motion.span
          key={i}
          className={`pointer-events-none absolute hidden select-none opacity-80 drop-shadow-[0_6px_10px_rgba(247,112,158,0.25)] sm:block ${f.c}`}
          style={{ x: mouse.x * ((i % 3) + 1) * 18, y: mouse.y * ((i % 3) + 1) * 18 }}
        >
          <motion.span
            className="inline-block"
            animate={{ y: [0, -22, 0], rotate: [-6, 8, -6] }}
            transition={{ duration: 12 + i, repeat: Infinity, ease: "easeInOut" }}
          >
            {f.e}
          </motion.span>
        </motion.span>
      ))}

      <div className="container-lux">
        {/* Viku — the girl from the Instagram profile picture */}
        <motion.a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Say hi to Viku on Instagram"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.2 }}
          className="group relative mx-auto mb-6 flex w-fit items-end gap-3"
        >
          <span className="relative block">
            <span className="absolute -inset-1.5 rounded-full bg-[conic-gradient(#F7709E,#FFD36E,#B9A2F2,#7CCBA6,#F7709E)] opacity-90 transition-transform duration-700 group-hover:rotate-180" />
            <Mascot className="relative h-24 w-24 animate-bob border-4 border-white bg-white sm:h-28 sm:w-28" />
          </span>
          <span className="relative mb-6 -rotate-3 rounded-2xl rounded-bl-sm border-2 border-white bg-white px-4 py-2 text-left font-cute text-xl leading-tight text-blush-600 shadow-sticker transition-transform group-hover:-rotate-1 group-hover:scale-105">
            Hi, I'm Viku! ♡
            <span className="block font-sans text-xs font-semibold text-ink-soft">say hi @vikuslittleloops</span>
          </span>
        </motion.a>

        <motion.span
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: easeLux }}
          className="sticker mb-7 -rotate-2"
        >
          <span className="h-2 w-2 animate-pulse-dot rounded-full bg-blush-400" />
          {eyebrow}
          <span aria-hidden="true">🧶</span>
        </motion.span>

        <h1 key={titleLine + titleAccent} className="heading-display text-balance text-[clamp(2.6rem,7.2vw,5.6rem)] font-bold leading-[1.05]">
          <SplitText text={titleLine} />
          <br />
          <SplitText
            text={titleAccent}
            className="squiggle font-cute text-[1.18em] font-bold text-blush-500 drop-shadow-[0_3px_0_#FFE1EC]"
            delay={0.4}
          />
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: easeLux, delay: 0.9 }}
          className="mx-auto mt-5 max-w-xl px-2 font-serif text-[clamp(1rem,2.2vw,1.45rem)] text-ink-soft sm:mt-7 sm:max-w-2xl sm:px-0 sm:text-[clamp(1.15rem,2.2vw,1.55rem)]"
        >
          {subtitle}
        </motion.p>

        {slides.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: easeLux, delay: 1.0 }}
            className="relative mx-auto mt-10 w-full max-w-[280px] rotate-2 sm:mt-12 sm:max-w-[320px]"
          >
            {/* Washi-tape corners */}
            <span aria-hidden="true" className="absolute -left-5 -top-3 z-10 h-7 w-20 -rotate-[28deg] rounded-sm bg-blush-200/90 shadow-sm" />
            <span aria-hidden="true" className="absolute -right-5 -top-3 z-10 h-7 w-20 rotate-[28deg] rounded-sm bg-butter/90 shadow-sm" />
            <div className="rounded-xl3 border-[6px] border-white bg-white shadow-[0_10px_0_0_#FFC9DC]">
              <Slideshow
                photos={slides}
                interval={1000}
                className="aspect-[4/5] w-full rounded-[32px]"
              />
            </div>
            <span aria-hidden="true" className="absolute -bottom-5 -right-5 grid h-14 w-14 animate-bob place-items-center rounded-full border-4 border-white bg-blush-400 text-2xl text-white shadow-soft">
              ♡
            </span>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: easeLux, delay: 1.1 }}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:gap-4"
        >
          <Button to="/shop" className="w-full max-w-xs sm:w-auto">{ctaPrimary}</Button>
          <Button to="/about" variant="ghost" className="w-full max-w-xs sm:w-auto">{ctaSecondary}</Button>
        </motion.div>
      </div>

      {/* Scroll indicator — static so it never overlaps the hero content */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="mt-10 flex flex-col items-center gap-1 font-cute text-xl text-blush-500"
      >
        <motion.span
          className="text-3xl"
          animate={{ y: [0, 10, 0], rotate: [0, 20, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          🧶
        </motion.span>
        scroll for cuteness
      </motion.div>
    </header>
  );
}
