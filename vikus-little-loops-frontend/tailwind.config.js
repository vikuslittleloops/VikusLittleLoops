/** @type {import('tailwindcss').Config} */
export default {
  // The admin panel has its own: tailwind.admin.config.js.
  content: ["./index.html", "./src/**/*.{js,jsx}", "!./src/admin/**", "./scripts/prerender.mjs"],
  theme: {
    extend: {
      colors: {
        // ===== Strawberry-milk pastel palette (cute makeover) =====
        // Token names are unchanged so every page picks up the new look.
        cream: "#FFF7F9", // strawberry milk
        ivory: "#FFFDFD",
        blush: {
          50: "#FFF0F5",
          100: "#FFE1EC",
          200: "#FFC9DC",
          300: "#FFAECA",
          400: "#FF8FB5",
          500: "#F7709E", // bubblegum pink
          600: "#E65A8A",
          700: "#C2416E",
        },
        rose: {
          soft: "#FFDDE8",
          gold: "#F7C6A3",
        },
        peach: "#FFE3D1",
        butter: "#FFF1B8",
        mint: { DEFAULT: "#C9F0DD", deep: "#5DB88E" },
        sky: "#D6ECFF",
        // "olive" was the accent green — now a sweet minty sage
        olive: { DEFAULT: "#7CCBA6", deep: "#3E9E73" },
        sand: "#FBEBDD",
        mauve: "#F2DDF0",
        lavender: "#EADFFF",
        ink: { DEFAULT: "#4A2C3A", soft: "#7A5A68" }, // berry cocoa
        warmgray: "#A8909A",
      },
      fontFamily: {
        display: ['"Fredoka"', '"Quicksand"', "system-ui", "sans-serif"],
        serif: ['"Quicksand"', '"Quicksand Fallback"', "system-ui", "sans-serif"],
        sans: ['"Nunito"', "system-ui", "sans-serif"],
        cute: ['"Caveat"', '"Caveat Fallback"', "cursive"],
      },
      boxShadow: {
        soft: "0 14px 34px -16px rgba(230,90,138,0.35)",
        lift: "0 26px 50px -20px rgba(230,90,138,0.45)",
        glow: "0 0 0 4px rgba(247,112,158,0.18)",
        squish: "0 5px 0 0 #C2416E",
        "squish-sm": "0 3px 0 0 #C2416E",
        sticker: "0 4px 0 0 rgba(74,44,58,0.12)",
      },
      borderRadius: {
        xl2: "28px",
        xl3: "40px",
        blob: "42% 58% 55% 45% / 48% 42% 58% 52%",
      },
      transitionTimingFunction: {
        lux: "cubic-bezier(0.16, 1, 0.3, 1)",
        bouncy: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0) rotate(-6deg)" },
          "50%": { transform: "translateY(-18px) rotate(8deg)" },
        },
        blob: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "50%": { transform: "translate(40px,-30px) scale(1.08)" },
        },
        spinSlow: { to: { transform: "rotate(360deg)" } },
        pulseDot: {
          "0%,100%": { opacity: "0.4", transform: "scale(0.8)" },
          "50%": { opacity: "1", transform: "scale(1.4)" },
        },
        wiggle: {
          "0%,100%": { transform: "rotate(-4deg)" },
          "50%": { transform: "rotate(4deg)" },
        },
        twinkle: {
          "0%,100%": { opacity: "0.3", transform: "scale(0.7) rotate(0deg)" },
          "50%": { opacity: "1", transform: "scale(1.1) rotate(20deg)" },
        },
        bob: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        float: "float 10s ease-in-out infinite",
        blob: "blob 20s ease-in-out infinite",
        "spin-slow": "spinSlow 24s linear infinite",
        "pulse-dot": "pulseDot 2.4s ease-in-out infinite",
        wiggle: "wiggle 2.8s ease-in-out infinite",
        twinkle: "twinkle 2.6s ease-in-out infinite",
        bob: "bob 3.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
