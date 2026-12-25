import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FiAlertTriangle, FiBox, FiHeart, FiPackage, FiShoppingBag, FiStar, FiTrendingUp, FiUsers } from "react-icons/fi";
import { getStats } from "@/admin/lib/adminApi";
import { inr, plural } from "@/admin/lib/format";
import { Heading, Loaded, PageTitle, Panel, StatusPill, statusName } from "@/admin/components/AdminUI";

export default function Dashboard() {
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: getStats, staleTime: 0, refetchInterval: 60_000, refetchOnWindowFocus: true });
  return (
    <>
      <PageTitle title="Dashboard" subtitle="Your little boutique at a glance" />
      <Loaded query={stats}>{(data) => <Overview {...data} />}</Loaded>
    </>
  );
}

function Overview({ cards: c, revenue_series: week, status_breakdown: stages, recent_orders: orders, recent_custom_orders: requests }) {
  const earned = week.reduce((sum, d) => sum + d.revenue, 0);
  const hidden = c.products - c.published_products;
  const paidOnly = c.paid_orders !== undefined; // a server without the update counts every checkout
  const numbers = [
    ["Revenue", inr(c.revenue), `${inr(earned)} in the last 7 days`, "/admin/orders", FiTrendingUp],
    paidOnly
      ? ["Paid orders", c.paid_orders, c.unpaid_orders ? `${plural(c.unpaid_orders, "checkout")} not paid` : "Every checkout is paid", "/admin/orders", FiShoppingBag]
      : ["Orders", c.orders, "Paid or not", "/admin/orders", FiShoppingBag],
    ["To make and send", c.to_make, "Paid, not sent yet", "/admin/orders?show=make", FiPackage],
    ["New custom requests", c.new_custom_orders, "Waiting for your answer", "/admin/custom-orders", FiHeart],
    ["Reviews to check", c.pending_reviews, "Not on the website yet", "/admin/reviews", FiStar],
    ["Low stock", c.low_stock, "3 or fewer left", "/admin/products?show=low", FiAlertTriangle],
    ["Products in the shop", c.published_products, hidden ? `${hidden} hidden` : "None hidden", "/admin/products", FiBox],
    ["Customers", c.customers, "With an account", "/admin/customers", FiUsers],
  ].filter(([, value]) => value !== undefined);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {numbers.map(([label, value, note, to, Icon]) => (
          <li key={label}>
            <Link to={to} className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-panel p-4 transition-colors hover:bg-hover">
              <span className="flex items-start gap-2 text-sm text-muted"><Icon size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />{label}</span>
              <span className="font-display text-2xl font-semibold text-strong">{value}</span>
              <span className="text-xs text-faint">{note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel>
          <Heading hint={`${inr(earned)} from paid orders`}>Revenue, last 7 days</Heading>
          {earned > 0 ? <Week days={week} /> : <Nothing>No paid orders in the last 7 days.</Nothing>}
        </Panel>
        <Panel>
          <Heading hint={paidOnly ? "How far each paid order is" : "All checkouts, paid or not"}>Orders by stage</Heading>
          {stages.length ? <Stages rows={stages} /> : <Nothing>No orders yet.</Nothing>}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel>
          <Heading>Recent Orders</Heading>
          <Recent rows={orders} empty="No orders yet." link={(o) => `/admin/orders?open=${o.id}`} title={(o) => o.name || "No name"} note={(o) => o.order_number}>
            {(o) => <><span className="tabular-nums text-strong">{inr(o.total)}</span><StatusPill status={o.payment_status === "paid" || o.status === "cancelled" ? o.status : o.payment_status} /></>}
          </Recent>
        </Panel>
        <Panel>
          <Heading>Recent Custom Orders</Heading>
          <Recent rows={requests} empty="No custom requests yet." link={() => "/admin/custom-orders"} title={(o) => o.name}>
            {(o) => <StatusPill status={o.status} />}
          </Recent>
        </Panel>
      </div>
    </>
  );
}

const Nothing = ({ children }) => <p className="grid h-52 place-items-center text-center text-muted">{children}</p>;

function Recent({ rows, empty, link, title, note, children }) {
  if (!rows.length) return <p className="py-8 text-center text-muted">{empty}</p>;
  return (
    <ul className="-mx-2">
      {rows.map((o) => (
        <li key={o.id}>
          <Link to={link(o)} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm hover:bg-hover">
            <span className="min-w-0 flex-1">
              <span className="block truncate">{title(o)}</span>
              {note && <span className="block text-xs text-faint">{note(o)}</span>}
            </span>
            {children(o)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- charts
const short = (n) => (n >= 10_000 ? `₹${(n / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 })}K` : inr(Math.round(n)));

/** One column per day. Pointing at one (or tabbing to it) tells the full date and the number of orders. */
function Week({ days }) {
  const top = Math.max(...days.map((d) => d.revenue));
  const label = (d, form) => (d.day ? new Date(`${d.day}T12:00:00Z`).toLocaleDateString("en-IN", { ...form, timeZone: "UTC" }) : d.date);
  return (
    <ol className="flex">
      {days.map((d, i) => (
        <li key={d.date} tabIndex={0} className="group relative min-w-0 flex-1 rounded-lg text-center">
          <span className="sr-only">
            {label(d, { weekday: "long", day: "numeric", month: "long" })}: {inr(d.revenue)}{d.orders === undefined ? "" : `, ${plural(d.orders, "order")}`}
          </span>
          <span aria-hidden="true">
            <span className="flex h-52 flex-col items-center justify-end border-b border-field/60 group-hover:bg-hover">
              <span className={`text-xs tabular-nums ${d.revenue ? "text-strong" : "text-faint"}`}>{d.revenue ? short(d.revenue) : "0"}</span>
              {d.revenue > 0 && <span className="mt-1 w-6 max-w-[60%] rounded-t bg-bar" style={{ height: `${Math.max(1, (d.revenue / top) * 85)}%` }} />}
            </span>
            <span className="mt-2 block text-xs text-muted">{label(d, { weekday: "short" })}</span>
            <span className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border border-line bg-panel px-3 py-2 text-left text-xs text-strong shadow-xl group-hover:block group-focus:block ${i < 2 ? "left-0" : i > 4 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
              {label(d, { weekday: "short", day: "numeric", month: "short" })}<br />
              <b>{inr(d.revenue)}</b>{d.orders === undefined ? "" : ` · ${plural(d.orders, "order")}`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** One bar per stage, in the order an order goes through them. */
function Stages({ rows }) {
  const count = Object.fromEntries(rows.map((r) => [r.status, r.count]));
  const list = ["pending", "confirmed", "crafting", "shipped", "delivered", "cancelled"].filter((s) => count[s] || !["pending", "cancelled"].includes(s));
  const top = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="grid gap-y-3 text-sm">
      {list.map((s) => (
        <li key={s} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
          <span className="text-muted">{statusName(s)}</span>
          <span className="flex items-center gap-2 border-l border-field/60">
            {count[s] > 0 && <span aria-hidden="true" className="h-6 rounded-r bg-bar" style={{ width: `${(count[s] / top) * 85}%` }} />}
            <span className="pl-0.5 tabular-nums text-strong">{count[s] || 0}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
