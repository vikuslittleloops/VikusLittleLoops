import shop from "./tailwind.config.js";

// The admin panel has its own stylesheet (src/admin/admin.css, which also says
// what each colour is in the dark and in the light look). It loads with the
// panel, so shoppers never download it.
const names = [
  "page", "panel", "inset", "hover", // backgrounds, from back to front
  "line", "field", // borders: of boxes, and of things you type in
  "strong", "body", "muted", "faint", // text, from loud to quiet
  "accent", "btn", "btnhover", "bar", // the shop's pink
  "ok", "warn", "bad", "info", "violet", // what a label means
];

/** @type {import('tailwindcss').Config} */
export default {
  presets: [shop],
  content: ["./src/admin/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, `rgb(var(--adm-${n}) / <alpha-value>)`])),
    },
  },
};
