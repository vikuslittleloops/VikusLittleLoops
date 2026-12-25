import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiImage, FiMail, FiMessageCircle, FiPhone } from "react-icons/fi";
import { getCustomOrders, setCustomOrderStatus } from "@/admin/lib/adminApi";
import { day, dayTime, inr, whatsapp } from "@/admin/lib/format";
import { EmptyState, Loaded, PageTitle, Panel, Pill, StatusSelect, notify, statusName } from "@/admin/components/AdminUI";

const STATUSES = ["new", "reviewing", "quoted", "accepted", "declined", "completed"];

export default function CustomOrders() {
  const requests = useQuery({ queryKey: ["custom-orders"], queryFn: getCustomOrders, staleTime: 0, refetchInterval: 60_000 });
  return (
    <>
      <PageTitle title="Custom Orders" subtitle="Bespoke requests from your customers, newest first" />
      <Loaded query={requests}>
        {(list) => (list.length
          ? <ul className="grid gap-4">{list.map((o) => <li key={o.id}><Request o={o} /></li>)}</ul>
          : <EmptyState emoji="💝" text="No custom requests yet." />)}
      </Loaded>
    </>
  );
}

const contact = "inline-flex items-center gap-2 break-all py-1 text-muted hover:text-accent";
const money = (text) => (/^[\d,.]+$/.test(text.trim()) ? inr(text.replace(/,/g, "")) : text); // shoppers write "1500", but also "₹1500 max"

function Request({ o }) {
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (status) => setCustomOrderStatus(o.id, status),
    onSuccess: ({ status }) => {
      qc.setQueryData(["custom-orders"], (list) => list?.map((x) => (x.id === o.id ? { ...x, status } : x)));
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
      notify.ok(`The request from ${o.name} is now “${statusName(status)}”.`);
    },
    onError: notify.error,
  });
  const chat = whatsapp(o.phone);
  const wishes = [
    ["Colour", o.color], ["Size", o.size], ["Yarn", o.yarn],
    ["Budget", o.budget && money(o.budget)], ["Needed by", o.delivery_date && day(o.delivery_date)],
  ].filter(([, text]) => text);

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg text-strong">{o.name}</h2>
          <p className="text-xs text-faint">{dayTime(o.created_at)}</p>
          <div className="mt-1 flex flex-wrap gap-x-5 text-sm">
            <a href={`mailto:${o.email}`} className={contact}><FiMail size={14} className="shrink-0" aria-hidden="true" /> {o.email}</a>
            {o.phone && <a href={`tel:${o.phone}`} className={contact}><FiPhone size={14} className="shrink-0" aria-hidden="true" /> {o.phone}</a>}
            {chat && <a href={chat} target="_blank" rel="noreferrer" className={contact}><FiMessageCircle size={14} className="shrink-0" aria-hidden="true" /> Write on WhatsApp</a>}
          </div>
        </div>
        <StatusSelect label={`Status of the request from ${o.name}`} value={(save.isPending && save.variables) || o.status} options={STATUSES} onChange={save.mutate} busy={save.isPending} />
      </div>
      <p className="mt-3 whitespace-pre-line break-words text-sm">{o.details}</p>
      {wishes.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">{wishes.map(([name, text]) => <li key={name}><Pill>{name}: {text}</Pill></li>)}</ul>
      )}
      {o.inspiration_image_url && (
        <a href={o.inspiration_image_url} target="_blank" rel="noreferrer" className={`${contact} mt-2 text-sm`}><FiImage size={14} aria-hidden="true" /> See their inspiration picture</a>
      )}
    </Panel>
  );
}
