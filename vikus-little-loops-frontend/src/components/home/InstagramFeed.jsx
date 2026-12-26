import { useState } from "react";
import { Link } from "react-router-dom";
import { m as motion } from "framer-motion";
import { FaInstagram } from "react-icons/fa";
import Mascot from "@/components/ui/Mascot";
import { photo } from "@/lib/format";
import { INSTAGRAM_URL, INSTAGRAM_DM_URL, INSTAGRAM_HANDLE, INSTAGRAM_POSTS } from "@/lib/instagram";

function PostTile({ p, i }) {
  const [noPhoto, setNoPhoto] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: i % 2 ? 2 : -2 }}
      whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 1.2 : -1.2 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 140, damping: 16, delay: (i % 4) * 0.06 }}
      whileHover={{ rotate: 0, y: -6 }}
      className="group relative overflow-hidden rounded-[26px] border-4 border-white bg-white shadow-[0_8px_0_0_#FFC9DC]"
    >
      <a href={`https://www.instagram.com/${INSTAGRAM_HANDLE}/${p.post}/`} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on Instagram`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[20px]" style={{ background: p.tint }}>
          {!noPhoto ? (
            <img
              src={photo(`/ig/${p.slug}.jpg`)}
              alt={p.title}
              loading="lazy"
              onError={() => setNoPhoto(true)}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <span className="grid h-full w-full place-items-center text-6xl transition-transform duration-700 group-hover:scale-110 sm:text-7xl">
              {p.emoji}
            </span>
          )}
          <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-blush-500 shadow-sm">
            <FaInstagram />
          </span>
        </div>
      </a>
      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
        <p className="truncate font-display text-sm font-semibold text-ink">{p.title}</p>
        <Link to={p.to || `/product/${p.slug}`} className="shrink-0 rounded-full bg-blush-100 px-3 py-1 font-display text-xs font-semibold text-blush-600 transition-colors hover:bg-blush-400 hover:text-white">
          Shop ♡
        </Link>
      </div>
    </motion.div>
  );
}

/** "Follow along on Instagram" — Viku + recent posts, each linking to its shop product. */
export default function InstagramFeed() {
  return (
    <section className="container-lux py-14 sm:py-20">
      <div className="mx-auto mb-12 flex max-w-3xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="relative shrink-0" aria-label="Open @vikuslittleloops on Instagram">
          <span className="absolute -inset-2 rounded-full bg-[conic-gradient(#F7709E,#FFD36E,#B9A2F2,#7CCBA6,#F7709E)]" />
          <Mascot className="relative h-32 w-32 border-[5px] border-white bg-white" />
        </a>
        <div>
          <span className="sticker -rotate-2">✦ Straight from our Instagram ♡</span>
          <h2 className="heading-display mt-3 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-tight">
            Follow the loops <span className="squiggle font-cute text-blush-500">@{INSTAGRAM_HANDLE}</span>
          </h2>
          <p className="mt-2 font-serif text-lg text-ink-soft">
            Every piece you see on our Instagram can be ordered right here — tap <b className="text-blush-500">Shop ♡</b> on any post.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 sm:gap-6 md:grid-cols-4">
        {INSTAGRAM_POSTS.map((p, i) => (
          <PostTile key={p.post} p={p} i={i} />
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F7709E] via-[#E15FA3] to-[#B9A2F2] px-7 py-3.5 font-display text-base font-semibold text-white shadow-squish transition-transform active:translate-y-[3px]"
        >
          <FaInstagram className="text-xl" /> Follow @{INSTAGRAM_HANDLE}
        </a>
        <a
          href={INSTAGRAM_DM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border-2 border-blush-300 bg-white px-7 py-3 font-display text-base font-semibold text-blush-600 transition-transform hover:-translate-y-0.5"
        >
          💌 DM for custom orders
        </a>
      </div>
    </section>
  );
}
