import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import { createCategory, deleteCategory, getAdminProducts, getCategories, updateCategory } from "@/admin/lib/adminApi";
import { plural, slugify } from "@/admin/lib/format";
import { mayLeave, useUnsaved } from "@/admin/lib/unsaved";
import { Button, EmptyState, Field, Heading, IconButton, Input, Loaded, PageTitle, Panel, Pill, Thumb, Toggle, notify } from "@/admin/components/AdminUI";
import { Photos, UploadBox, useUpload } from "@/admin/components/Photos";

export default function Categories() {
  const qc = useQueryClient();
  const categories = useQuery({ queryKey: ["categories-admin"], queryFn: getCategories });
  const products = useQuery({ queryKey: ["admin-products"], queryFn: getAdminProducts });
  const [editing, setEditing] = useState(null); // a category, or {} for a new one
  const pieces = (c) => products.data?.filter((p) => p.category?.id === c.id).length;

  const refresh = () => ["categories-admin", "admin-products", "admin-stats"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
  const remove = useMutation({
    mutationFn: (c) => deleteCategory(c.id),
    onSuccess: (_, c) => { refresh(); notify.ok(`${c.name} is deleted.`); },
    onError: notify.error,
  });
  const askRemove = (c) => {
    const n = pieces(c);
    const left = n ? `\n\n${plural(n, "piece")} will be left without a category. They stay in the shop.` : "";
    if (window.confirm(`Delete the category “${c.name}”? This can't be undone.${left}`)) remove.mutate(c);
  };

  return (
    <>
      <PageTitle
        title="Categories"
        subtitle="Groups of pieces in the shop. A new one shows up as soon as it has a piece."
        action={!editing && <Button icon={FiPlus} onClick={() => setEditing({})}>Add category</Button>}
      />
      {editing && <CategoryForm key={editing.id || "new"} category={editing} close={() => setEditing(null)} saved={refresh} last={Math.max(0, ...(categories.data || []).map((c) => c.sort_order))} />}
      <Loaded query={categories}>
        {(list) => (list.length ? (
          <Panel flush>
            <ul className="divide-y divide-line">
              {[...list].sort((a, b) => a.sort_order - b.sort_order).map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                  {c.image_url
                    ? <Thumb src={c.image_url} />
                    : <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent/10 text-xl">{c.emoji || "🧶"}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-strong">{c.name}</span>
                    <span className="block text-xs text-faint">{products.data ? plural(pieces(c), "piece") : " "}</span>
                  </span>
                  {!c.is_active && <Pill>Hidden</Pill>}
                  <span className="flex gap-2">
                    <IconButton label={`Edit ${c.name}`} icon={FiEdit2} onClick={() => { if (mayLeave()) { setEditing(c); window.scrollTo(0, 0); } }} />
                    <IconButton label={`Delete ${c.name}`} icon={FiTrash2} look="danger" disabled={remove.isPending} onClick={() => askRemove(c)} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : <EmptyState text="No categories yet." />)}
      </Loaded>
    </>
  );
}

function CategoryForm({ category, close, saved, last }) {
  const isNew = !category.id;
  const start = {
    name: category.name || "", emoji: category.emoji || "", slug: category.slug || "", image_url: category.image_url || "",
    sort_order: String(category.sort_order ?? last + 1), is_active: category.is_active ?? true,
  };
  const [form, setForm] = useState(start);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const up = useUpload((photo) => set({ image_url: photo.url }));
  const changed = JSON.stringify(form) !== JSON.stringify(start);
  useUnsaved(changed || up.busy);

  const save = useMutation({
    mutationFn: () => {
      const data = { ...form, slug: slugify(form.slug || form.name), emoji: form.emoji.trim() || null, image_url: form.image_url || null, sort_order: Number(form.sort_order) || 0 };
      return isNew ? createCategory(data) : updateCategory(category.id, data);
    },
    onSuccess: () => { saved(); notify.ok(`${form.name} is saved.`); close(); },
    onError: notify.error,
  });

  return (
    <Panel className="mb-6">
      <Heading>{isNew ? "New category" : `Edit ${category.name}`}</Heading>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <div className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
          <Field label="Name"><Input value={form.name} onChange={(name) => set({ name })} maxLength={120} required autoFocus /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Emoji" hint="Shown when there is no photo"><Input value={form.emoji} onChange={(emoji) => set({ emoji })} placeholder="🌷" maxLength={8} /></Field>
            <Field label="Position" hint="1 comes first"><Input type="number" min="0" step="1" value={form.sort_order} onChange={(sort_order) => set({ sort_order })} required /></Field>
          </div>
          <Field label="Web address" hint={isNew ? "Made from the name. Best left as it is." : "Best left as it is."} error={!isNew && form.slug !== start.slug && "Careful: links to the old address, for example from Google or Instagram, stop working."}>
            <Input value={form.slug || slugify(form.name)} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} required maxLength={120} />
          </Field>
          <Toggle label="Show in the shop" checked={form.is_active} onChange={(is_active) => set({ is_active })} />
          <div className="lg:col-span-2">
            <p className="mb-1.5 text-[0.8rem] font-semibold text-muted">Photo <span className="font-normal text-faint">(without one, the shop uses a photo of a piece from this category)</span></p>
            {form.image_url
              ? <Photos photos={[form.image_url]} onRemove={() => set({ image_url: "" })} />
              : <UploadBox up={up} multiple={false} />}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button type="submit" icon={FiSave} busy={save.isPending} disabled={up.busy}>{save.isPending ? "Saving…" : "Save"}</Button>
          <Button look="plain" onClick={close}>Cancel</Button>
        </div>
      </form>
    </Panel>
  );
}
