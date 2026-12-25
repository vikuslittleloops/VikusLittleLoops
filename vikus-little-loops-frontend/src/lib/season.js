// A seasonal nudge for the home and product pages, shown only while it is true.
// Pieces take 2–3 weeks to make plus a few days with the courier, so the last
// safe order day for 14 February is about 18 January.
export function season(now = new Date()) {
  const day = (now.getMonth() + 1) * 100 + now.getDate(); // 18 January = 118
  const to = "/collections/valentines-day-gifts";
  if (day >= 1220 || day <= 118) return { text: "For Valentine's Day, order by 18 January", to };
  if (day <= 214) return { text: "Valentine's Day is close. Ask us on WhatsApp what can be ready in time", to };
  return null;
}
