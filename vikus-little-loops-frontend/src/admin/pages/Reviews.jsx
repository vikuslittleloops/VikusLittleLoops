import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiCheck, FiEyeOff, FiPlus, FiTrash2 } from "react-icons/fi";
import { approveReview, createReview, deleteReview, getAdminProducts, getReviews } from "@/admin/lib/adminApi";
import { day } from "@/admin/lib/format";
import { useUnsaved } from "@/admin/lib/unsaved";
import { Area, Button, EmptyState, Field, Heading, IconButton, Input, Loaded, PageTitle, Panel, Pill, Select, notify } from "@/admin/components/AdminUI";
import { Photos, UploadBox, useUpload } from "@/admin/components/Photos";
import { img } from "@/lib/format";

export default function Reviews() {
  const qc = useQueryClient();
  const reviews = useQuery({ queryKey: ["admin-reviews"], queryFn: getReviews });
  const products = useQuery({ queryKey: ["admin-products"], queryFn: getAdminProducts });
  const [adding, setAdding] = useState(false);
  const refresh = () => ["admin-reviews", "admin-stats"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));

  const approve = useMutation({
    mutationFn: (r) => approveReview(r.id),
    onSuccess: (r) => { refresh(); notify.ok(r.is_approved ? `The review by ${r.author_name} is on the website.` : `The review by ${r.author_name} is off the website.`); },
    onError: notify.error,
  });
  const remove = useMutation({
    mutationFn: (r) => deleteReview(r.id),
    onSuccess: (_, r) => { refresh(); notify.ok(`The review by ${r.author_name} is deleted.`); },
    onError: notify.error,
  });
  const busy = approve.isPending || remove.isPending;
  const about = (r) => (r.product_id ? r.product?.name || products.data?.find((p) => p.id === r.product_id)?.name || "a piece" : "The whole shop");

  return (
    <>
      <PageTitle
        title="Reviews"
        subtitle="Reviews from customers wait here until you approve them"
        action={!adding && <Button icon={FiPlus} onClick={() => setAdding(true)}>Add Review</Button>}
      />
      {adding && <ReviewForm products={products.data} close={() => setAdding(false)} saved={refresh} />}
      <Loaded query={reviews}>
        {(list) => (list.length ? (
          <ul className="grid gap-4">
            {[...list].sort((a, b) => a.is_approved - b.is_approved).map((r) => (
              <li key={r.id}>
                <Panel className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <b className="font-display text-lg font-medium text-strong">{r.author_name}</b>
                      <Stars n={r.rating} />
                      {r.is_approved ? <Pill tone="ok">On the website</Pill> : <Pill tone="warn">Waiting for you</Pill>}
                    </p>
                    <p className="text-xs text-faint">{about(r)} · {day(r.created_at)}</p>
                    {r.title && <p className="mt-2 font-medium">{r.title}</p>}
                    {r.body && <p className="mt-1 whitespace-pre-line break-words text-sm">{r.body}</p>}
                    {r.photo_url && (
                      <a href={img(r.photo_url, 1200)} target="_blank" rel="noreferrer" aria-label={`Photo from ${r.author_name}, full size`} className="mt-3 inline-block rounded-xl">
                        <img src={img(r.photo_url, 200)} alt="" loading="lazy" className="h-24 w-24 rounded-xl border border-line object-cover" />
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {r.is_approved
                      ? <Button look="plain" icon={FiEyeOff} disabled={busy} onClick={() => approve.mutate(r)}>Take off</Button>
                      : <Button look="good" icon={FiCheck} disabled={busy} onClick={() => approve.mutate(r)}>Approve</Button>}
                    <IconButton label={`Delete the review by ${r.author_name}`} icon={FiTrash2} look="danger" disabled={busy} onClick={() => { if (window.confirm(`Delete the review by ${r.author_name}? This can't be undone.`)) remove.mutate(r); }} />
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="⭐" text="No reviews yet." />)}
      </Loaded>
    </>
  );
}

const Stars = ({ n }) => <span role="img" aria-label={`${n} of 5 stars`} className="tracking-wider text-accent">{"★".repeat(n)}{"☆".repeat(5 - n)}</span>;

const EMPTY = { product_id: "", author_name: "", rating: 5, title: "", body: "", photo_url: "" };

function ReviewForm({ products, close, saved }) {
  const [form, setForm] = useState(EMPTY);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const up = useUpload((photo) => set({ photo_url: photo.url }));
  useUnsaved(form !== EMPTY || up.busy);

  const create = useMutation({
    mutationFn: () => createReview({
      ...form, author_name: form.author_name.trim(), body: form.body.trim(), title: form.title.trim() || null,
      product_id: Number(form.product_id) || null, photo_url: form.photo_url || null,
    }),
    onSuccess: () => { saved(); notify.ok("The review is on the website."); close(); },
    onError: notify.error,
  });

  return (
    <Panel className="mb-6">
      <Heading hint="For something a customer really wrote to you, for example on Instagram or WhatsApp">New Review</Heading>
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="About"><Select value={form.product_id} onChange={(product_id) => set({ product_id })} options={[["", "The whole shop"], ...(products || []).map((p) => [p.id, p.name])]} /></Field>
          <Field label="Customer name"><Input value={form.author_name} onChange={(author_name) => set({ author_name })} placeholder="Aisha, Mumbai" required maxLength={120} /></Field>
          <fieldset>
            <legend className="mb-1.5 text-[0.8rem] font-semibold text-muted">Stars</legend>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-label={`${n} of 5 stars`} aria-pressed={form.rating === n} onClick={() => set({ rating: n })} className={`h-11 w-11 rounded-lg text-2xl ${n <= form.rating ? "text-accent" : "text-faint"}`}>
                  {n <= form.rating ? "★" : "☆"}
                </button>
              ))}
            </div>
          </fieldset>
          <Field label="Title (optional)"><Input value={form.title} onChange={(title) => set({ title })} placeholder="So adorable!" maxLength={160} /></Field>
          <Field label="What they wrote" className="lg:col-span-2"><Area rows={3} value={form.body} onChange={(body) => set({ body })} placeholder="The tulips arrived beautifully packaged…" required /></Field>
          <div className="lg:col-span-2">
            <p className="mb-1.5 text-[0.8rem] font-semibold text-muted">Their photo (optional)</p>
            {form.photo_url ? <Photos photos={[form.photo_url]} onRemove={() => set({ photo_url: "" })} /> : <UploadBox up={up} multiple={false} />}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button type="submit" busy={create.isPending} disabled={up.busy}>{create.isPending ? "Adding…" : "Add & Publish"}</Button>
          <Button look="plain" onClick={close}>Cancel</Button>
        </div>
      </form>
    </Panel>
  );
}
