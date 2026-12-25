import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiExternalLink, FiPlus, FiSave, FiX } from "react-icons/fi";
import { createProduct, errText, getCategories, getProduct, updateProduct } from "@/admin/lib/adminApi";
import { inr, slugify } from "@/admin/lib/format";
import { useUnsaved } from "@/admin/lib/unsaved";
import { Area, Button, Field, Heading, IconButton, Input, Loaded, PageTitle, Panel, Select, Toggle, notify } from "@/admin/components/AdminUI";
import { Photos, UploadBox, toFront, useUpload, without } from "@/admin/components/Photos";
import { priceRange } from "@/lib/blocks";
import { productDescription, productTitle } from "@/lib/seoContent";

export default function ProductForm({ slug }) {
  // Always the newest version from the server, never one that was loaded earlier.
  const product = useQuery({ queryKey: ["admin-product", slug], queryFn: () => getProduct(slug), enabled: Boolean(slug), gcTime: 0, staleTime: Infinity, refetchOnReconnect: false });
  return (
    <>
      <PageTitle
        title={slug ? "Edit Product" : "New Product"}
        subtitle={slug ? product.data?.name : "A new piece for your shop"}
        action={slug && <a href={`/product/${slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 py-2 text-sm text-muted hover:text-accent"><FiExternalLink size={16} aria-hidden="true" /> See it on the website</a>}
      />
      {slug ? <Loaded query={product}>{(p) => <Form product={p} />}</Loaded> : <Form />}
    </>
  );
}

// ---------------------------------------------------------------- what the form edits, and what is sent
const FLAGS = ["is_published", "is_featured", "is_new_arrival", "is_best_seller", "is_trending"];
const TEXTS = ["name", "slug", "short_description", "long_description", "sku", "material", "weight", "dimensions", "care_instructions"];
const number = (n) => (Number(n) ? String(Number(n)) : "");

const toForm = (p = { is_published: true }) => ({
  ...Object.fromEntries(TEXTS.map((key) => [key, p[key] || ""])),
  ...Object.fromEntries(FLAGS.map((key) => [key, Boolean(p[key])])),
  price: number(p.price),
  discount_percent: number(p.discount_percent),
  stock: p.stock === undefined ? "" : String(Math.max(0, p.stock)),
  category_id: String(p.category_id || ""),
  images: [...(p.images || [])].sort((a, b) => b.is_primary - a.is_primary), // the main photo first
  options: (p.variants || []).map((v) => ({ ...v, key: v.id, price: number(v.price_override) })),
});

function toPayload(form) {
  const empty = (key) => form[key].trim() || null;
  const own = form.options.map((o) => Number(o.price));
  return {
    ...Object.fromEntries(TEXTS.map((key) => [key, empty(key)])),
    ...Object.fromEntries(FLAGS.map((key) => [key, form[key]])),
    slug: slugify(form.slug || form.name),
    price: own.length && own.every(Boolean) ? Math.min(...own) : Number(form.price), // the shop sorts by this price
    discount_percent: Number(form.discount_percent),
    stock: Number(form.stock),
    category_id: Number(form.category_id) || null,
    images: form.images.map((im, i) => ({ url: im.url, public_id: im.public_id || null, alt_text: im.alt_text || null, is_primary: i === 0, sort_order: i })),
    variants: form.options.map((o) => ({
      ...(o.id && { id: o.id }), variant_name: o.variant_name.trim(), color_label: o.color_label?.trim() || null,
      price_override: Number(o.price) || null, image_url: o.image_url || null, image_public_id: o.image_public_id || null,
    })),
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const optionsOf = (list) => list.map((v) => [v.variant_name, Number(v.price_override) || null, v.image_url || null].join("|")).sort();

// ---------------------------------------------------------------- the form
function Form({ product }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const back = `/admin/products${useLocation().state?.list || ""}`; // the list as it was
  const categories = useQuery({ queryKey: ["categories-admin"], queryFn: getCategories });
  const [start] = useState(() => toForm(product));
  const [form, setForm] = useState(start);
  const [uploads, setUploads] = useState(0); // how many boxes are uploading right now
  const set = (patch) => setForm((f) => ({ ...f, ...(typeof patch === "function" ? patch(f) : patch) }));
  const box = (key) => ({ value: form[key], onChange: (value) => set({ [key]: value }) });

  // Only what was changed is sent: if a piece is sold while this page is open,
  // saving a new text must not put the old stock back.
  const data = toPayload(form);
  const before = useMemo(() => toPayload(start), [start]);
  const changes = Object.fromEntries(Object.entries(data).filter(([key, value]) => !same(value, before[key])));
  const changed = !same(changes, {});
  useUnsaved(changed || uploads > 0);

  const save = useMutation({
    mutationFn: () => (product ? updateProduct(product.id, changes) : createProduct(data)),
    onSuccess: (saved) => {
      for (const key of ["admin-products", "admin-stats", "products", "product"]) qc.invalidateQueries({ queryKey: [key] });
      if (changes.variants && !same(optionsOf(saved.variants), optionsOf(data.variants))) {
        notify.error(`${saved.name} is saved, but not its options. They can be changed once the server has its latest update.`);
      } else {
        notify.ok(`${saved.name} is saved${saved.is_published ? "" : " and hidden from the shop"}.`);
      }
      navigate(back, { replace: true });
    },
  });

  const photos = useUpload((photo) => set((f) => ({ images: [...f.images, photo] })), setUploads);
  const setOption = (key, patch) => set((f) => ({ options: f.options.map((o) => (o.key === key ? { ...o, ...patch } : o)) }));
  const addOption = () => set((f) => ({ options: [...f.options, { key: `new${Date.now()}`, variant_name: "", color_label: f.options[0]?.color_label || "", price: "", image_url: null, image_public_id: null }] }));
  const labels = new Set(form.options.map((o) => o.color_label || ""));
  const pricedByOptions = form.options.length > 0 && form.options.every((o) => Number(o.price));
  const [low, high] = priceRange(data);

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Panel className="space-y-4">
            <Field label="Name"><Input {...box("name")} required maxLength={200} autoFocus={!product} /></Field>
            <Field label="Short text" hint="One or two sentences, shown next to the photo"><Area rows={2} maxLength={400} {...box("short_description")} /></Field>
            <Field label="Longer text" hint="Shown under “About this piece”. An empty line starts a new paragraph."><Area rows={6} {...box("long_description")} /></Field>
          </Panel>

          <Panel>
            <Heading hint="The first photo is the main one. Press a star to make another photo the main one.">Photos</Heading>
            <UploadBox up={photos} />
            <Photos
              photos={form.images.map((im) => im.url)}
              names={["Main photo"]}
              onRemove={(i) => set((f) => ({ images: without(f.images, i) }))}
              onFirst={(i) => set((f) => ({ images: toFront(f.images, i) }))}
            />
          </Panel>

          <Panel>
            <Heading hint="Only if the shopper has to choose something, for example a size or a colour" action={<Button look="soft" icon={FiPlus} onClick={addOption}>Add an option</Button>}>Options</Heading>
            {form.options.length > 0 && (
              <>
                <Field label="What does the shopper choose?" className="mb-4 sm:max-w-xs">
                  <Input
                    maxLength={80}
                    placeholder={labels.size > 1 ? "Different for each option" : "Size, Colour, Design…"}
                    value={labels.size > 1 ? "" : [...labels][0]}
                    onChange={(color_label) => set((f) => ({ options: f.options.map((o) => ({ ...o, color_label })) }))}
                  />
                </Field>
                <ul className="space-y-3">
                  {form.options.map((o, i) => (
                    <Option key={o.key} n={i + 1} option={o} price={form.price} change={(patch) => setOption(o.key, patch)} remove={() => set((f) => ({ options: f.options.filter((x) => x.key !== o.key) }))} track={setUploads} />
                  ))}
                </ul>
              </>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel className="space-y-4">
            <Toggle label="Show in the shop" hint="When this is off, its page says “Coming to the shop very soon”" checked={form.is_published} onChange={(is_published) => set({ is_published })} />
            <div className="grid grid-cols-2 items-start gap-4">
              {pricedByOptions
                ? <div><p className="mb-1.5 text-[0.8rem] font-semibold text-muted">Price</p><p className="py-2.5 text-sm">Each option has its own price.</p></div>
                : <Field label="Price (₹)" hint={form.options.length > 0 && "For options without their own price"}><Input type="number" min="1" step="0.01" required={form.is_published} {...box("price")} /></Field>}
              <Field label="Discount (%)" hint="Empty: no discount"><Input type="number" min="0" max="99" step="1" {...box("discount_percent")} /></Field>
            </div>
            {(data.discount_percent > 0 || pricedByOptions) && low > 0 && (
              <p className="rounded-xl bg-inset px-3.5 py-2.5 text-sm">Shoppers pay {inr(low)}{high > low && ` to ${inr(high)}`}{data.discount_percent > 0 && low === high && ` instead of ${inr(data.price)}`}.</p>
            )}
            <div className="grid grid-cols-2 items-start gap-4">
              <Field label="How many do you have?" hint={form.options.length ? "All options together. 0: sold out" : "0: sold out"}><Input type="number" min="0" step="1" required {...box("stock")} /></Field>
              <Field label="Category"><Select {...box("category_id")} options={[["", "No category"], ...(categories.data || (product?.category ? [product.category] : [])).map((c) => [c.id, c.name])]} /></Field>
            </div>
          </Panel>

          <Panel>
            <Heading hint="On the photo you see only one: New, else Best seller, else Trending">Labels</Heading>
            <Toggle label="New" checked={form.is_new_arrival} onChange={(is_new_arrival) => set({ is_new_arrival })} />
            <Toggle label="Best seller" hint="Also shown in “Viku's picks” on the homepage" checked={form.is_best_seller} onChange={(is_best_seller) => set({ is_best_seller })} />
            <Toggle label="Trending" checked={form.is_trending} onChange={(is_trending) => set({ is_trending })} />
            <Toggle label="Featured" hint="Comes first in the shop" checked={form.is_featured} onChange={(is_featured) => set({ is_featured })} />
          </Panel>

          <Panel className="space-y-4">
            <Heading hint="All of these can stay empty">Details</Heading>
            <Field label="Care"><Area rows={2} {...box("care_instructions")} /></Field>
            <Field label="Material"><Input maxLength={160} {...box("material")} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Size"><Input maxLength={120} placeholder="25 × 20 cm" {...box("dimensions")} /></Field>
              <Field label="Weight"><Input maxLength={60} placeholder="120 g" {...box("weight")} /></Field>
            </div>
            <Field label="SKU" hint="Your own number for this piece"><Input maxLength={80} {...box("sku")} /></Field>
          </Panel>

          <Panel className="space-y-4">
            <Heading hint="Made from the name, the short text and the price">How Google shows it</Heading>
            <div className="break-words">
              <p className="text-xs text-faint">vikuslittleloops.com › product › {data.slug}</p>
              <p className="mt-1 text-lg leading-snug text-info">{productTitle({ name: data.name || "…" })}</p>
              <p className="mt-1 text-sm text-muted">{productDescription({ ...data, name: data.name || "…" }, low)}</p>
            </div>
            <Field label="Web address" hint={!product && "Made from the name. Best left as it is."} error={changes.slug && product && "Careful: links to the old address, for example from Google or Instagram, stop working."}>
              <Input value={form.slug || slugify(form.name)} onChange={(text) => set({ slug: text.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} required maxLength={120} />
            </Field>
          </Panel>
        </div>
      </div>

      <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {save.isError && <p role="alert" className="mb-3 text-sm text-bad">{errText(save.error)}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" icon={FiSave} busy={save.isPending} disabled={!changed || uploads > 0}>{save.isPending ? "Saving…" : product ? "Save" : "Add product"}</Button>
          <Button look="plain" to={back}>Cancel</Button>
          <span role="status" className="text-sm text-warn">{uploads > 0 ? "A photo is still uploading…" : changed && !save.isPending ? "Not saved yet" : ""}</span>
        </div>
      </div>
    </form>
  );
}

function Option({ option: o, n, price, change, remove, track }) {
  const up = useUpload((photo) => change({ image_url: photo.url, image_public_id: photo.public_id }), track);
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex items-start gap-3">
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[1fr_9rem]">
          <Field label={`Option ${n}`}><Input value={o.variant_name} onChange={(variant_name) => change({ variant_name })} required maxLength={200} placeholder="for example Small" /></Field>
          <Field label="Price (₹)"><Input type="number" min="1" step="0.01" value={o.price} onChange={(value) => change({ price: value })} placeholder={Number(price) ? `Same (${Number(price)})` : ""} /></Field>
        </div>
        <IconButton label={`Remove option ${n}`} icon={FiX} onClick={remove} className="mt-6" />
      </div>
      <div className="mt-3">
        {o.image_url
          ? <Photos photos={[o.image_url]} size="h-20 w-20" className="" onRemove={() => change({ image_url: null, image_public_id: null })} />
          : <UploadBox compact up={up} multiple={false} />}
      </div>
    </li>
  );
}
