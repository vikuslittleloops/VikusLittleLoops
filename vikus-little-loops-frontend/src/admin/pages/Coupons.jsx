import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import { createCoupon, deleteCoupon, getCoupons, needsServerUpdate, updateCoupon } from "@/admin/lib/adminApi";
import { day, inr } from "@/admin/lib/format";
import { mayLeave, useUnsaved } from "@/admin/lib/unsaved";
import { Button, EmptyState, Field, Heading, IconButton, Input, Loaded, PageTitle, Panel, Pill, Select, notify } from "@/admin/components/AdminUI";

// A coupon's last day counts until midnight in India.
const lastDay = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "");
const endOf = (date) => (date ? `${date}T23:59:59+05:30` : null);

export default function Coupons() {
  const qc = useQueryClient();
  const coupons = useQuery({ queryKey: ["coupons"], queryFn: getCoupons });
  const [editing, setEditing] = useState(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["coupons"] });

  const change = useMutation({
    mutationFn: (c) => updateCoupon(c.id, { is_active: !c.is_active }),
    onSuccess: (c) => { refresh(); notify.ok(`${c.code} is switched ${c.is_active ? "on" : "off"}.`); },
    onError: notify.error,
  });
  const remove = useMutation({
    mutationFn: (c) => deleteCoupon(c.id),
    onSuccess: (_, c) => { refresh(); notify.ok(`${c.code} is deleted.`); },
    onError: notify.error,
  });
  const busy = change.isPending || remove.isPending;

  return (
    <>
      <PageTitle title="Coupons" subtitle="Codes your customers can type in at checkout" />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.6fr]">
        <CouponForm key={editing?.id || "new"} coupon={editing} close={() => setEditing(null)} saved={refresh} />
        <Panel flush>
          {needsServerUpdate(coupons.error)
            ? <p className="p-5 text-sm text-muted">Your coupons appear here once the server has its latest update. New ones can already be created.</p>
            : (
              <Loaded query={coupons}>
                {(list) => (list.length ? (
                  <ul className="divide-y divide-line">
                    {list.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                        <div className="min-w-0 flex-1 basis-52">
                          <p className="flex flex-wrap items-center gap-2"><span className="font-mono font-semibold text-strong">{c.code}</span><State c={c} /></p>
                          <p className="mt-1 text-sm">{c.discount_type === "percent" ? `${Number(c.value)}%` : inr(c.value)} off</p>
                          <p className="text-xs text-faint">{conditions(c)}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button look="plain" disabled={busy} onClick={() => change.mutate(c)}>{c.is_active ? "Switch off" : "Switch on"}</Button>
                          <IconButton label={`Edit ${c.code}`} icon={FiEdit2} onClick={() => { if (mayLeave()) { setEditing(c); window.scrollTo(0, 0); } }} />
                          <IconButton label={`Delete ${c.code}`} icon={FiTrash2} look="danger" disabled={busy} onClick={() => { if (window.confirm(`Delete the coupon ${c.code}? This can't be undone.`)) remove.mutate(c); }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState emoji="🎟️" text="No coupons yet." />)}
              </Loaded>
            )}
        </Panel>
      </div>
    </>
  );
}

function State({ c }) {
  if (!c.is_active) return <Pill>Off</Pill>;
  if (c.expires_at && new Date(c.expires_at) < new Date()) return <Pill tone="bad">Ended</Pill>;
  if (c.usage_limit !== null && c.used_count >= c.usage_limit) return <Pill tone="bad">Used up</Pill>;
  return <Pill tone="ok">On</Pill>;
}

const conditions = (c) => [
  Number(c.min_order_amount) > 0 && `orders of ${inr(c.min_order_amount)} or more`,
  c.usage_limit ? `used ${c.used_count} of ${c.usage_limit} times` : `used ${c.used_count} ${c.used_count === 1 ? "time" : "times"}`,
  c.expires_at && `until ${day(c.expires_at)}`,
].filter(Boolean).join(" · ");

function CouponForm({ coupon, close, saved }) {
  const start = {
    code: coupon?.code || "", discount_type: coupon?.discount_type || "percent", value: coupon ? String(Number(coupon.value)) : "",
    min_order_amount: coupon && Number(coupon.min_order_amount) ? String(Number(coupon.min_order_amount)) : "",
    usage_limit: coupon?.usage_limit ? String(coupon.usage_limit) : "", last_day: lastDay(coupon?.expires_at),
  };
  const [form, setForm] = useState(start);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  useUnsaved(JSON.stringify(form) !== JSON.stringify(start));
  const percent = form.discount_type === "percent";

  const save = useMutation({
    mutationFn: () => {
      const { last_day, ...rest } = form;
      const data = {
        ...rest, code: form.code.trim().toUpperCase(), value: Number(form.value), min_order_amount: Number(form.min_order_amount) || 0,
        usage_limit: Number(form.usage_limit) || null, expires_at: endOf(last_day),
      };
      return coupon ? updateCoupon(coupon.id, data) : createCoupon({ ...data, is_active: true });
    },
    onSuccess: (c) => { saved(); notify.ok(`${c.code} is ${coupon ? "saved" : "ready to use"}.`); setForm(start); close(); },
    onError: notify.error,
  });

  return (
    <Panel>
      <Heading>{coupon ? `Edit ${coupon.code}` : "New coupon"}</Heading>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
        <Field label="Code" hint="Capital or small letters make no difference"><Input className="uppercase placeholder:normal-case" placeholder="for example WELCOME10" value={form.code} onChange={(code) => set({ code })} required minLength={2} maxLength={40} autoComplete="off" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Kind"><Select value={form.discount_type} onChange={(discount_type) => set({ discount_type })} options={[["percent", "Percent (%)"], ["fixed", "Rupees (₹)"]]} /></Field>
          <Field label={percent ? "How much (%)" : "How much (₹)"}><Input type="number" min={percent ? 1 : 0.01} max={percent ? 99 : 999999} step="0.01" value={form.value} onChange={(value) => set({ value })} required /></Field>
        </div>
        <div className="grid grid-cols-2 items-start gap-4">
          <Field label="Smallest order (₹)" hint="Empty: any order"><Input type="number" min="0" step="0.01" value={form.min_order_amount} onChange={(min_order_amount) => set({ min_order_amount })} /></Field>
          <Field label="How many times" hint="Empty: no limit"><Input type="number" min="1" step="1" value={form.usage_limit} onChange={(usage_limit) => set({ usage_limit })} /></Field>
        </div>
        <Field label="Last day" hint="Empty: it doesn't end"><Input type="date" value={form.last_day} onChange={(last_day) => set({ last_day })} /></Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" icon={coupon ? FiSave : FiPlus} busy={save.isPending}>{coupon ? "Save" : "Create Coupon"}</Button>
          {coupon && <Button look="plain" onClick={close}>Cancel</Button>}
        </div>
      </form>
    </Panel>
  );
}
