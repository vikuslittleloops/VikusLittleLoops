import { m as motion } from "framer-motion";
import { fadeUp, reveal } from "@/lib/motion";

export default function SectionHeading({ kicker, title, subtitle, align = "center" }) {
  const alignment = align === "center" ? "text-center mx-auto" : "text-left";
  return (
    <motion.div
      variants={fadeUp}
      {...reveal}
      className={`mb-9 max-w-2xl sm:mb-14 ${alignment}`}
    >
      {kicker && (
        <span className="sticker -rotate-2 text-[0.8rem]">
          <span className="animate-twinkle text-butter drop-shadow-[0_1px_0_#F7C6A3]">✦</span>
          {kicker}
          <span className="text-blush-400">♡</span>
        </span>
      )}
      <h2 className="heading-display mt-4 text-[clamp(2rem,4.4vw,3.2rem)] leading-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 font-serif text-lg font-medium text-ink-soft">{subtitle}</p>
      )}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 12"
        className={`mt-5 h-3 w-28 text-blush-300 ${align === "center" ? "mx-auto" : ""}`}
      >
        <path
          d="M2 6 Q 12 0 22 6 T 42 6 T 62 6 T 82 6 T 102 6 T 118 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}
