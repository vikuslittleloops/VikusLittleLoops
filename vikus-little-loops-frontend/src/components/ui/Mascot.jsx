import { useState } from "react";

/**
 * Viku — the girl from the @vikuslittleloops Instagram profile picture.
 * Shows /mascot.webp (the profile picture, a small copy of mascot.png) and
 * falls back to a drawn look-alike until that file is added.
 */
export default function Mascot({ className = "", alt = "Viku, the maker behind Viku's Little Loops" }) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src="/mascot.webp"
        alt={alt}
        onError={() => setFailed(true)}
        className={`aspect-square rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={alt} className={`aspect-square rounded-full ${className}`}>
      <circle cx="100" cy="100" r="100" fill="#FBD3CF" />
      {/* hair back */}
      <path d="M48 96c0-40 22-62 52-62s52 22 52 62v58c0 10-8 14-16 10l-8-4H72l-8 4c-8 4-16 0-16-10z" fill="#8A4B2F" />
      {/* body / pink top */}
      <path d="M50 200c4-34 24-50 50-50s46 16 50 50z" fill="#F46F8E" />
      <path d="M86 152l14 16 14-16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* neck + face */}
      <rect x="90" y="132" width="20" height="20" rx="8" fill="#FBE3D6" />
      <ellipse cx="100" cy="102" rx="40" ry="42" fill="#FDEBDF" />
      {/* fringe */}
      <path d="M58 98c2-34 22-52 46-52 20 0 36 14 40 40-14-4-26-14-32-26-8 18-30 32-54 38z" fill="#9A5434" />
      {/* eyes */}
      <ellipse cx="83" cy="108" rx="7" ry="9" fill="#4A2C3A" />
      <ellipse cx="117" cy="108" rx="7" ry="9" fill="#4A2C3A" />
      <circle cx="85" cy="105" r="2.6" fill="#fff" />
      <circle cx="119" cy="105" r="2.6" fill="#fff" />
      {/* blush + smile */}
      <ellipse cx="72" cy="122" rx="8" ry="4.5" fill="#F7A1B5" opacity=".75" />
      <ellipse cx="128" cy="122" rx="8" ry="4.5" fill="#F7A1B5" opacity=".75" />
      <path d="M93 124q7 7 14 0" fill="none" stroke="#C2416E" strokeWidth="3" strokeLinecap="round" />
      {/* yarn ball + hook in hands */}
      <circle cx="132" cy="170" r="16" fill="#F7709E" />
      <path d="M120 162q12 6 24 0M118 172q14 6 28 0M124 182q8 3 16 0" fill="none" stroke="#FFD1DF" strokeWidth="2.5" />
      <path d="M150 150l-14 22" stroke="#C9A27A" strokeWidth="4" strokeLinecap="round" />
      {/* hearts */}
      <path d="M40 58c-4-6 4-12 8-6 4-6 12 0 8 6l-8 8z" fill="#F7709E" />
      <path d="M156 132c-3-4 3-9 6-4 3-5 9 0 6 4l-6 6z" fill="#F7709E" />
    </svg>
  );
}
