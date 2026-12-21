import { useEffect, useState } from "react";
import { img } from "@/lib/format";

/**
 * Crossfading slideshow — cycles through photos automatically.
 * Used for the hero strip and the homepage gallery (admin-uploaded).
 */
export default function Slideshow({ photos = [], interval = 1000, className = "", imgClassName = "" }) {
  const [idx, setIdx] = useState(0);
  const [seen, setSeen] = useState(0); // furthest photo shown so far

  useEffect(() => {
    if (photos.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % photos.length), interval);
    return () => clearInterval(t);
  }, [photos.length, interval]);

  useEffect(() => setSeen((s) => Math.max(s, idx)), [idx]);

  if (!photos.length) return null;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Only fetch the next photo, not the whole set at once. */}
      {photos.slice(0, Math.max(seen, idx) + 2).map((src, i) => (
        <img
          key={src + i}
          src={img(src)}
          alt=""
          loading={i === 0 ? "eager" : "lazy"}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            i === idx ? "opacity-100" : "opacity-0"
          } ${imgClassName}`}
        />
      ))}
    </div>
  );
}
