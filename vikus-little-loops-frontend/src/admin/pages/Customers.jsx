import { useQuery } from "@tanstack/react-query";
import { FiCopy } from "react-icons/fi";
import { getCustomers, getSubscribers, needsServerUpdate } from "@/admin/lib/adminApi";
import { day, plural } from "@/admin/lib/format";
import { Button, EmptyState, Heading, Loaded, PageTitle, Panel, Pill, notify } from "@/admin/components/AdminUI";

const COLUMNS = "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_8rem_minmax(0,1.4fr)_7rem]";

export default function Customers() {
  const customers = useQuery({ queryKey: ["customers"], queryFn: getCustomers });
  return (
    <>
      <PageTitle title="Customers" subtitle="People with an account. Guests who ordered without one are in Orders." />
      <Loaded query={customers}>
        {(list) => (list.length ? (
          <Panel flush>
            <div aria-hidden="true" className={`hidden gap-4 border-b border-line px-5 py-3 text-xs text-faint lg:grid ${COLUMNS}`}>
              <span>Name</span><span>Email</span><span>Phone</span><span>Address</span><span>Joined</span>
            </div>
            <ul className="divide-y divide-line">
              {list.map((c) => (
                <li key={c.id} className={`grid gap-x-4 gap-y-1 px-4 py-3.5 text-sm sm:px-5 ${COLUMNS}`}>
                  <span className="font-medium text-strong">{c.name}</span>
                  <span className="min-w-0">
                    <a href={`mailto:${c.email}`} className="break-all text-muted hover:text-accent">{c.email}</a>
                    {!c.is_email_verified && <span className="ml-2"><Pill tone="warn">Email not confirmed</Pill></span>}
                  </span>
                  <span>{c.phone ? <a href={`tel:${c.phone}`} className="text-muted hover:text-accent">{c.phone}</a> : <span className="text-faint">No phone</span>}</span>
                  <span className="break-words text-muted">{[c.address, c.city, c.state, c.pincode].filter(Boolean).join(", ") || <span className="text-faint">No address yet</span>}</span>
                  <span className="text-faint"><span className="lg:hidden">Joined </span>{day(c.created_at)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : <EmptyState emoji="🌸" text="No customer accounts yet." />)}
      </Loaded>
      <Newsletter />
    </>
  );
}

function Newsletter() {
  const subscribers = useQuery({ queryKey: ["subscribers"], queryFn: getSubscribers });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(subscribers.data.map((s) => s.email).join(", "));
      notify.ok(`${plural(subscribers.data.length, "address", "addresses")} copied. Paste them into the Bcc line of your email.`);
    } catch {
      notify.error("The browser didn't allow copying. Select the addresses and copy them by hand.");
    }
  };
  return (
    <Panel className="mt-6">
      <Heading
        hint="Everyone who typed their email into “newsletter” on the website"
        action={subscribers.data?.length > 0 && <Button look="soft" icon={FiCopy} onClick={copy}>Copy all addresses</Button>}
      >
        Newsletter
      </Heading>
      {needsServerUpdate(subscribers.error)
        ? <p className="text-sm text-muted">This list appears here once the server has its latest update.</p>
        : (
          <Loaded query={subscribers}>
            {(list) => (list.length ? (
              <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 xl:grid-cols-3">
                {list.map((s) => <li key={s.id} className="flex justify-between gap-3"><span className="min-w-0 break-all">{s.email}</span><span className="shrink-0 text-faint">{day(s.created_at)}</span></li>)}
              </ul>
            ) : <p className="text-sm text-muted">Nobody has signed up yet.</p>)}
          </Loaded>
        )}
    </Panel>
  );
}
