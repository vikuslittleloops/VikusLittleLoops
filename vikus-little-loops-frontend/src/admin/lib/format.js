export { inr } from "@/lib/format";

const INDIA = { timeZone: "Asia/Kolkata" };
const DAY = { day: "numeric", month: "short", year: "numeric" };
export const day = (date) => new Date(date).toLocaleDateString("en-IN", { ...DAY, ...INDIA });
export const dayTime = (date) => new Date(date).toLocaleString("en-IN", { ...DAY, hour: "numeric", minute: "2-digit", ...INDIA });

/** "Tulip Bouquet (red)" -> "tulip-bouquet-red": the end of a web address. */
export const slugify = (text) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

/** Opens a WhatsApp chat with an Indian mobile number, or null if it isn't one. */
export function whatsapp(phone) {
  const digits = (phone || "").replace(/\D/g, "").replace(/^(0|91)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `https://wa.me/91${digits}` : null;
}

export const plural = (n, one, many = `${one}s`) => `${Number(n).toLocaleString("en-IN")} ${n === 1 ? one : many}`;
