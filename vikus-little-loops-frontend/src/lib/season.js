// A seasonal nudge for the home and product pages, shown only while it is true.
// Pieces take 2–3 weeks to make plus 4–6 days with the courier: 27 days at most.
// 15 January leaves 3 spare days before 14 February (the owner's choice).
export function season(now = new Date()) {
  const day = (now.getMonth() + 1) * 100 + now.getDate(); // 15 January = 115
  const to = "/collections/valentines-day-gifts";
  if (day >= 1220 || day <= 115) return { text: "For Valentine's Day, order by 15 January", to };
  if (day <= 214) return { text: "Valentine's Day is close. Ask us on WhatsApp what can be ready in time", to };
  return null;
}
