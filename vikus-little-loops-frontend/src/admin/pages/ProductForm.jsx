import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiExternalLink, FiSave, FiX } from "react-icons/fi";
import { createProduct, errText, getCategories, getProduct, updateProduct } from "@/admin/lib/adminApi";
import { choicesProblem, fromLists, newKey, pricedList, toLists } from "@/admin/lib/choices";
import { inr, slugify } from "@/admin/lib/format";
import { useUnsaved } from "@/admin/lib/unsaved";
import { Area, Button, Chip, Field, Heading, IconButton, Input, Loaded, PageTitle, Panel, Select, Toggle, notify } from "@/admin/components/AdminUI";
import { ChoiceLists } from "@/admin/components/ChoiceLists";
import { Photos, UploadBox, toFront, useUpload, without } from "@/admin/components/Photos";
import { GIFT_PAGES, giftTags, onGiftPage } from "@/content/collections";
import { priceRange } from "@/lib/blocks";
import { OWN_ABOUT, aboutText } from "@/lib/productInfo";
import { GIFTS, productDescription, productTitle } from "@/lib/seoContent";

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
const TEXTS = ["name", "slug", "short_description", "sku", "material", "weight", "dimensions", "care_instructions"];
const number = (n) => (Number(n) ? String(Number(n)) : "");

const toForm = (p = { is_published: true }) => ({
  ...Object.fromEntries(TEXTS.map((key) => [key, p[key] || ""])),
  ...Object.fromEntries(FLAGS.map((key) => [key, Boolean(p[key])])),
  ...toLists(p), // sizes, colours and other choices
  about: aboutText(p),
  stored: { about: aboutText(p), long: p.long_description || null }, // as it was
  price: number(p.price),
  discount_percent: number(p.discount_percent),
  stock: p.stock === undefined ? "" : String(Math.max(0, p.stock)),
  category_id: String(p.category_id || ""),
  tags: p.tags || [], // also holds the gift pages chosen by hand
  images: [...(p.images || [])].sort((a, b) => b.is_primary - a.is_primary), // the main photo first
  details: (p.details || []).map((d) => ({ ...d, key: newKey() })),
});

const aboutChanged = ({ about, stored }) => about.trim() !== stored.about.trim();
const toPayload = (form) => ({
  ...Object.fromEntries(TEXTS.map((key) => [key, form[key].trim() || null])),
  ...Object.fromEntries(FLAGS.map((key) => [key, form[key]])),
  ...fromLists(form), // the price too
  long_description: aboutChanged(form) ? form.about.trim() || null : form.stored.long,
  slug: slugify(form.slug || form.name),
  discount_percent: Number(form.discount_percent),
  stock: Number(form.stock),
  category_id: Number(form.category_id) || null,
  tags: aboutChanged(form) ? [...form.tags.filter((t) => t !== OWN_ABOUT), OWN_ABOUT] : form.tags,
  images: form.images.map((im, i) => ({ url: im.url, public_id: im.public_id || null, alt_text: im.alt_text || null, is_primary: i === 0, sort_order: i })),
  details: form.details.map((d) => ({ label: d.label.trim(), value: d.value.trim() })),
});

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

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
  if (changes.options || changes.variants) Object.assign(changes, { options: data.options, variants: data.variants }); // they belong together
  const changed = !same(changes, {});
  const problem = choicesProblem(form);
  useUnsaved(changed || uploads > 0);

  const save = useMutation({
    mutationFn: () => (product ? updateProduct(product.id, changes) : createProduct(data)),
    onSuccess: (saved) => {
      for (const key of ["admin-products", "admin-stats", "products", "product"]) qc.invalidateQueries({ queryKey: [key] });
      if (saved.details === undefined && (changes.variants || changes.details)) {
        notify.error(`${saved.name} is saved, but the server needs its latest update before it can keep sizes, colours and extra details completely. Please check this piece again after that.`);
      } else {
        notify.ok(`${saved.name} is saved${saved.is_published ? "" : " and hidden from the shop"}.`);
      }
      navigate(back, { replace: true });
    },
  });

  const photos = useUpload((photo) => set((f) => ({ images: [...f.images, photo] })), setUploads);
  const choices = data.options.length > 0;
  const priced = pricedList(form.lists);
  const [low, high] = priceRange(data);
  const piece = { ...data, tags: form.tags, category: categories.data?.find((c) => c.id === data.category_id) || product?.category };

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Panel className="space-y-4">
            <Field label="Name"><Input {...box("name")} required maxLength={200} autoFocus={!product} /></Field>
            <Field label="Short text" hint="One or two sentences, shown next to the photo"><Area rows={2} maxLength={400} {...box("short_description")} /></Field>
            <Field
              label="About this piece"
              hint={<>
                The whole text lower down on the page. Every new line is a new paragraph, and ## in front of a line makes it a small heading.
                {/\]\(/.test(form.about) && " [Words](address) is a link."}
                {/\{[a-z0-9-]+\^?\}/.test(form.about) && " {name-of-a-piece} turns into its price today."}
                {product && " A line like “Make it a set”, with today's prices, is added by itself."}
              </>}
            ><Area rows={12} {...box("about")} /></Field>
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

          <ChoiceLists form={form} set={set} track={setUploads} />

          <Panel className="space-y-4">
            <Heading hint="Shown next to the photo. All of these can stay empty.">Details</Heading>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Material"><Input maxLength={160} placeholder="Cotton yarn" {...box("material")} /></Field>
              <Field label="Measurements"><Input maxLength={120} placeholder="25 × 20 cm" {...box("dimensions")} /></Field>
              <Field label="Weight"><Input maxLength={60} placeholder="120 g" {...box("weight")} /></Field>
            </div>
            <Field label="Care"><Area rows={2} {...box("care_instructions")} /></Field>
            <MoreDetails details={form.details} set={set} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel className="space-y-4">
            <Toggle label="Show in the shop" hint="When this is off, its page says “Coming to the shop very soon”" checked={form.is_published} onChange={(is_published) => set({ is_published })} />
            <div className="grid grid-cols-2 items-start gap-4">
              {priced
                ? <div><p className="mb-1.5 text-[0.8rem] font-semibold text-muted">Price</p><p className="py-2.5 text-sm">Each {priced.kind === "other" ? "option" : priced.kind} has its own price.</p></div>
                : <Field label="Price (₹)" hint={choices && "The normal price"}><Input type="number" min="1" step="0.01" required={form.is_published} {...box("price")} /></Field>}
              <Field label="Discount (%)" hint="Empty: no discount"><Input type="number" min="0" max="99" step="1" {...box("discount_percent")} /></Field>
            </div>
            {(data.discount_percent > 0 || low < high || priced) && low > 0 && (
              <p className="rounded-xl bg-inset px-3.5 py-2.5 text-sm">Shoppers pay {inr(low)}{high > low && ` to ${inr(high)}`}{data.discount_percent > 0 && low === high && ` instead of ${inr(data.price)}`}.</p>
            )}
            <div className="grid grid-cols-2 items-start gap-4">
              <Field label="How many do you have?" hint={choices ? "All sizes, colours and so on together. 0: sold out" : "0: sold out"}><Input type="number" min="0" step="1" required {...box("stock")} /></Field>
              <Field label="Category"><Select {...box("category_id")} options={[["", "No category"], ...(categories.data || (product?.category ? [product.category] : [])).map((c) => [c.id, c.name])]} /></Field>
            </div>
            <Field label="SKU" hint="Your own number for this piece. It can stay empty."><Input maxLength={80} {...box("sku")} /></Field>
          </Panel>

          <Panel>
            <Heading hint="On the photo you see only one: New, else Best seller, else Trending">Labels</Heading>
            <Toggle label="New" checked={form.is_new_arrival} onChange={(is_new_arrival) => set({ is_new_arrival })} />
            <Toggle label="Best seller" hint="Also shown in “Viku's picks” on the homepage" checked={form.is_best_seller} onChange={(is_best_seller) => set({ is_best_seller })} />
            <Toggle label="Trending" checked={form.is_trending} onChange={(is_trending) => set({ is_trending })} />
            <Toggle label="Featured" hint="Comes first in the shop" checked={form.is_featured} onChange={(is_featured) => set({ is_featured })} />
          </Panel>

          <Panel>
            <Heading hint="Tick where this piece should also be shown. “Gifts under ₹500” fills itself by price.">Gift pages</Heading>
            {GIFT_PAGES.map((page) => (
              <Toggle key={page.slug} label={GIFTS.find((g) => g.slug === page.slug)?.label || page.h1} checked={onGiftPage(page, piece)} onChange={(on) => set({ tags: giftTags(page, piece, on) })} />
            ))}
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
        {(problem || save.isError) && <p role="alert" className="mb-3 text-sm text-bad">{problem || errText(save.error)}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" icon={FiSave} busy={save.isPending} disabled={!changed || uploads > 0 || Boolean(problem)}>{save.isPending ? "Saving…" : product ? "Save" : "Add product"}</Button>
          <Button look="plain" to={back}>Cancel</Button>
          <span role="status" className="text-sm text-warn">{uploads > 0 ? "A photo is still uploading…" : changed && !save.isPending ? "Not saved yet" : ""}</span>
        </div>
      </div>
    </form>
  );
}

const IDEAS = ["Yarn", "Lining", "Closure", "What you get"];

/** Any other fact about the piece: a name and its text. */
function MoreDetails({ details, set }) {
  const add = (label = "") => set((f) => ({ details: [...f.details, { key: newKey(), label, value: "" }] }));
  const change = (key, patch) => set((f) => ({ details: f.details.map((d) => (d.key === key ? { ...d, ...patch } : d)) }));
  const taken = details.map((d) => d.label.trim().toLowerCase());
  return (
    <div>
      <p className="mb-1.5 text-[0.8rem] font-semibold text-muted">More details</p>
      {details.length > 0 && (
        <ul className="mb-3 space-y-4 sm:space-y-2">
          {details.map((d) => (
            <li key={d.key} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[11rem_1fr_auto]">
              <Input aria-label="Name of this detail" value={d.label} onChange={(label) => change(d.key, { label })} required maxLength={60} autoFocus={!d.label} placeholder="for example Lining" />
              <Input aria-label={`Text for ${d.label.trim() || "this detail"}`} value={d.value} onChange={(value) => change(d.key, { value })} required maxLength={500} autoFocus={Boolean(d.label) && !d.value} placeholder="for example Soft cotton inside" className="order-1 col-span-2 sm:order-none sm:col-span-1" />
              <IconButton label={`Remove ${d.label.trim() || "this detail"}`} icon={FiX} onClick={() => set((f) => ({ details: f.details.filter((x) => x.key !== d.key) }))} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {IDEAS.filter((idea) => !taken.includes(idea.toLowerCase())).map((idea) => <Chip key={idea} onClick={() => add(idea)}>{idea}</Chip>)}
        <Chip main onClick={() => add()}>Another detail</Chip>
      </div>
    </div>
  );
}
