import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiCheck, FiChevronDown, FiFileText, FiMail, FiMapPin, FiMessageCircle, FiPhone, FiSearch } from "react-icons/fi";
import { getOrders, setOrderPayment, setOrderStatus } from "@/admin/lib/adminApi";
import { day, dayTime, inr, whatsapp } from "@/admin/lib/format";
import { Button, Choices, EmptyState, Loaded, PageTitle, Panel, Pill, StatusPill, StatusSelect, inputClass, notify, statusName } from "@/admin/components/AdminUI";

const STATUSES = ["pending", "confirmed", "crafting", "shipped", "delivered", "cancelled"];
const paid = (o) => o.payment_status === "paid";
const SHOW = [
  ["all", "All", () => true],
  ["make", "To make and send", (o) => paid(o) && ["pending", "confirmed", "crafting"].includes(o.status)],
  ["sent", "Sent", (o) => paid(o) && ["shipped", "delivered"].includes(o.status)],
  ["unpaid", "Not paid", (o) => !paid(o) && o.status !== "cancelled"],
  ["cancelled", "Cancelled", (o) => o.status === "cancelled"],
];

export default function Orders() {
  const orders = useQuery({ queryKey: ["orders"], queryFn: getOrders, staleTime: 0, refetchInterval: 60_000, refetchOnWindowFocus: true });
  return (
    <>
      <PageTitle title="Orders" subtitle="Press an order to see its pieces, the address and the payment" />
      <Loaded query={orders}>
        {(list) => (list.length ? <OrderList list={list} /> : <EmptyState emoji="🛍️" text="No orders yet." />)}
      </Loaded>
    </>
  );
}

function OrderList({ list }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const openId = Number(params.get("open"));
  const show = SHOW.find(([key]) => key === params.get("show")) || SHOW[0];
  const go = (next) => setParams({ ...(show[0] !== "all" && { show: show[0] }), ...next }, { replace: true });

  const words = search.trim().toLowerCase();
  const found = list.filter(show[2]).filter((o) => !words || [
    o.order_number, o.ship_name, o.ship_email, o.ship_phone, o.ship_city, o.payment_reference, ...o.items.map((i) => i.product_name),
  ].some((text) => text?.toLowerCase().includes(words)));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Choices label="Which orders" value={show[0]} onChange={(key) => setParams(key === "all" ? {} : { show: key }, { replace: true })} options={SHOW.map(([key, text, test]) => [key, text, list.filter(test).length])} />
        <div className="relative w-full sm:w-64">
          <FiSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input type="search" aria-label="Search orders" placeholder="Name, number, phone…" value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputClass} !pl-10`} />
        </div>
      </div>
      {found.length ? (
        <Panel flush>
          <div aria-hidden="true" className="hidden gap-4 border-b border-line px-5 py-3 text-xs text-faint lg:flex">
            <span className={`grid flex-1 gap-4 ${COLUMNS}`}><span>Order</span><span>Customer</span><span>Total</span><span>Payment</span></span>
            <span className="w-40">Status</span>
          </div>
          <ul className="divide-y divide-line">
            {found.map((o) => <Order key={o.id} o={o} open={openId === o.id} onToggle={() => go(openId === o.id ? {} : { open: o.id })} />)}
          </ul>
        </Panel>
      ) : <EmptyState emoji="🔎" text={words ? `Nothing found for “${search.trim()}”.` : "No orders here."} />}
    </>
  );
}

const COLUMNS = "lg:grid-cols-[8rem_minmax(0,1fr)_6rem_6rem_1.25rem]";

function Order({ o, open, onToggle }) {
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: ({ status, payment }) => (payment ? setOrderPayment(o.id, payment) : setOrderStatus(o.id, status)),
    onSuccess: (fresh, { status }) => {
      qc.setQueryData(["orders"], (list) => list?.map((x) => (x.id === fresh.id ? fresh : x)));
      for (const key of ["orders", "admin-stats", "admin-products"]) qc.invalidateQueries({ queryKey: [key] });
      notify.ok(`${o.order_number} is now ${statusName(status || fresh.payment_status).toLowerCase()}.`);
    },
    onError: notify.error,
  });

  const chooseStatus = (status) => {
    if (status === "cancelled" && paid(o) && !window.confirm(`Cancel ${o.order_number}?\n\nIts pieces go back into stock. The money is not paid back by itself: do that in Razorpay.`)) return;
    save.mutate({ status });
  };
  const status = (save.isPending && save.variables.status) || o.status;

  return (
    <li>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 hover:bg-hover sm:px-5 lg:flex-nowrap">
        <button type="button" aria-expanded={open} onClick={onToggle} className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-lg text-left text-sm lg:flex-1 ${COLUMNS}`}>
          <span className="font-medium text-strong">{o.order_number}<span className="block text-xs font-normal text-faint">{day(o.created_at)}</span></span>
          <span className="order-3 min-w-0 lg:order-none">
            <span className="block truncate">{o.ship_name || "No name"}</span>
            <span className="block truncate text-xs text-faint">{o.ship_city}</span>
          </span>
          <span className="flex items-center justify-end gap-2 tabular-nums text-strong lg:justify-start">
            {inr(o.total)}<FiChevronDown size={18} aria-hidden="true" className={`text-muted transition-transform lg:hidden ${open ? "rotate-180" : ""}`} />
          </span>
          <span className="order-4 text-right lg:order-none lg:text-left"><StatusPill status={o.payment_status} /></span>
          <FiChevronDown size={18} aria-hidden="true" className={`hidden text-muted transition-transform lg:block ${open ? "rotate-180" : ""}`} />
        </button>
        <StatusSelect label={`Status of ${o.order_number}`} value={status} options={STATUSES} onChange={chooseStatus} busy={save.isPending} />
      </div>
      {open && <Details o={o} save={save} />}
    </li>
  );
}

const small = "mb-3 text-xs font-semibold text-faint";
const contact = "flex items-center gap-2 break-all py-1 text-muted hover:text-accent";

function Details({ o, save }) {
  const chat = whatsapp(o.ship_phone);
  const setPayment = (payment, question) => { if (window.confirm(question)) save.mutate({ payment }); };
  return (
    <div className="grid gap-6 border-t border-line bg-inset px-4 py-5 text-sm sm:px-5 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <h2 className={small}>Pieces</h2>
        <ul className="space-y-2">
          {o.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-4">
              <span>{it.product_name} <span className="text-faint">× {it.quantity}</span></span>
              <span className="tabular-nums">{inr(it.unit_price * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 tabular-nums">
          <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>
          {Number(o.discount_amount) > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>−{inr(o.discount_amount)}</dd></div>}
          <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>{Number(o.shipping_amount) > 0 ? inr(o.shipping_amount) : "Free"}</dd></div>
          <div className="flex justify-between pt-1 font-display text-base text-strong"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
        </dl>
        {o.notes && (
          <div className="mt-5 rounded-xl border border-line bg-panel p-4">
            <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold text-faint"><FiFileText size={14} aria-hidden="true" /> Customer’s note</h2>
            <p className="whitespace-pre-line break-words">{o.notes}</p>
          </div>
        )}
      </div>

      <div>
        <h2 className={small}>Customer and address</h2>
        <p className="font-medium text-strong">{o.ship_name || "No name"}</p>
        {o.ship_email && <a href={`mailto:${o.ship_email}`} className={contact}><FiMail size={14} className="shrink-0" aria-hidden="true" /> {o.ship_email}</a>}
        {o.ship_phone && <a href={`tel:${o.ship_phone}`} className={contact}><FiPhone size={14} className="shrink-0" aria-hidden="true" /> {o.ship_phone}</a>}
        {chat && <a href={chat} target="_blank" rel="noreferrer" className={contact}><FiMessageCircle size={14} className="shrink-0" aria-hidden="true" /> Write on WhatsApp</a>}
        <p className="flex items-start gap-2 py-1 text-muted">
          <FiMapPin size={14} className="mt-1 shrink-0" aria-hidden="true" />
          <span className="whitespace-pre-line break-words">
            {o.ship_address || "No address"}
            <span className="block">{[o.ship_city, o.ship_state, o.ship_pincode].filter(Boolean).join(", ")}</span>
          </span>
        </p>
        <p className="mt-1 text-xs text-faint">Placed {dayTime(o.created_at)}</p>

        <div className="mt-4 rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-3"><h2 className="text-xs font-semibold text-faint">Payment</h2><StatusPill status={o.payment_status} /></div>
          <p className="mt-2 break-all">Payment ID: {o.payment_reference ? <span className="font-mono">{o.payment_reference}</span> : <span className="text-faint">none yet</span>}</p>
          <div className="mt-3">
            {paid(o)
              ? <Button look="plain" busy={save.isPending} onClick={() => setPayment("unpaid", `Set ${o.order_number} back to not paid?\n\nIts pieces go back into stock.`)}>Set back to not paid</Button>
              : <Button look="good" icon={FiCheck} busy={save.isPending} onClick={() => setPayment("paid", `Mark ${o.order_number} as paid?\n\nOnly do this if you can see the money in Razorpay or your bank. The order is then confirmed and its pieces leave the stock.`)}>Mark as paid</Button>}
          </div>
        </div>
        {o.status === "cancelled" && paid(o) && <p className="mt-3"><Pill tone="warn">Paid, then cancelled: check the refund</Pill></p>}
        <p className="mt-3 text-xs text-faint">Customers don’t get a message when you change something here.</p>
      </div>
    </div>
  );
}
