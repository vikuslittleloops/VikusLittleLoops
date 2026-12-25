import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiExternalLink, FiEye, FiEyeOff, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { deleteProduct, getAdminProducts, updateProduct } from "@/admin/lib/adminApi";
import { plural } from "@/admin/lib/format";
import { Button, Choices, EmptyState, IconButton, Loaded, PageTitle, Panel, Pill, Select, Thumb, inputClass, notify } from "@/admin/components/AdminUI";
import { photoOf, priceText } from "@/lib/blocks";

const inShop = (p) => p.is_published !== false; // a server without the update doesn't say
const SHOW = [
  ["all", "All", () => true],
  ["live", "In the shop", inShop],
  ["hidden", "Hidden", (p) => !inShop(p)],
  ["low", "3 or fewer left", (p) => inShop(p) && p.stock <= 3],
  ["out", "Sold out", (p) => inShop(p) && p.stock <= 0],
  ["nophoto", "No photo", (p) => !photoOf(p)],
];

export default function Products() {
  const products = useQuery({ queryKey: ["admin-products"], queryFn: getAdminProducts, staleTime: 0 });
  return (
    <>
      <PageTitle title="Products" subtitle="Your handmade pieces, newest first" action={<Button to="/admin/products/new" icon={FiPlus}>New Product</Button>} />
      <Loaded query={products}>
        {(list) => (list.length ? <List list={list} /> : <EmptyState text="No products yet. Create your first piece." />)}
      </Loaded>
    </>
  );
}

function List({ list }) {
  // The filters are in the address, so Back (and saving a piece) returns to the same list.
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const show = SHOW.find(([key]) => key === params.get("show")) || SHOW[0];
  const category = params.get("cat") || "";
  const filter = (patch) => setParams((now) => {
    const next = new URLSearchParams(now);
    for (const [key, value] of Object.entries(patch)) value && value !== "all" ? next.set(key, value) : next.delete(key);
    return next;
  }, { replace: true });

  const categories = [...new Map(list.filter((p) => p.category).map((p) => [String(p.category.id), p.category.name]))].sort((a, b) => a[1].localeCompare(b[1]));
  const words = search.trim().toLowerCase();
  const some = list
    .filter((p) => !category || String(p.category?.id || "none") === category)
    .filter((p) => !words || [p.name, p.slug, p.sku].some((text) => text?.toLowerCase().includes(words)));
  const found = some.filter(show[2]);
  const choices = SHOW.map(([key, text, test]) => [key, text, some.filter(test).length]).filter(([key, , n]) => n || key === "all" || key === show[0]);

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72">
          <FiSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input type="search" aria-label="Search products" placeholder="Search by name" value={search} onChange={(e) => { setSearch(e.target.value); filter({ q: e.target.value }); }} className={`${inputClass} !pl-10`} />
        </div>
        <Select
          aria-label="Category"
          className="sm:!w-56"
          value={category}
          onChange={(cat) => filter({ cat })}
          options={[["", "All categories"], ...categories, ...(list.some((p) => !p.category) ? [["none", "Without a category"]] : [])]}
        />
      </div>
      <div className="mb-4"><Choices label="Which products" options={choices} value={show[0]} onChange={(key) => filter({ show: key })} /></div>
      {found.length
        ? <Panel flush><ul className="divide-y divide-line">{found.map((p) => <Row key={p.id} p={p} />)}</ul></Panel>
        : <EmptyState emoji="🔎" text={words ? `Nothing found for “${search.trim()}”.` : "No products here."} />}
    </>
  );
}

function Row({ p }) {
  const qc = useQueryClient();
  const edit = { to: `/admin/products/${p.slug}/edit`, state: { list: useLocation().search } };
  const refresh = () => ["admin-products", "admin-stats", "products"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
  const publish = useMutation({
    mutationFn: () => updateProduct(p.id, { is_published: !p.is_published }),
    onSuccess: ({ is_published }) => {
      qc.setQueryData(["admin-products"], (list) => list?.map((x) => (x.id === p.id ? { ...x, is_published } : x)));
      refresh();
      notify.ok(is_published ? `${p.name} is in the shop.` : `${p.name} is hidden from the shop.`);
    },
    onError: notify.error,
  });
  const remove = useMutation({
    mutationFn: () => deleteProduct(p.id),
    onSuccess: () => { refresh(); notify.ok(`${p.name} is deleted.`); },
    onError: notify.error,
  });
  const busy = publish.isPending || remove.isPending;
  const knowsHidden = p.is_published !== undefined;
  const askRemove = () => {
    const instead = p.is_published ? "\n\nTo take it out of the shop for a while, hide it instead (the eye button)." : "";
    if (window.confirm(`Delete “${p.name}”? This can't be undone, and links to it stop working.${instead}`)) remove.mutate();
  };

  const about = [
    p.category?.name || "Without a category", p.variants?.length > 0 && plural(p.variants.length, "option"),
    p.is_new_arrival && "New", p.is_best_seller && "Best seller", p.is_trending && "Trending", p.is_featured && "Featured",
  ].filter(Boolean);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 hover:bg-hover sm:flex-nowrap sm:px-5">
      <Link {...edit} className="flex w-full min-w-0 items-center gap-3 rounded-lg sm:flex-1">
        <Thumb src={photoOf(p)} className={`h-14 w-14 rounded-xl ${inShop(p) ? "" : "opacity-60"}`} />
        <span className="min-w-0">
          <span className="block font-medium text-strong">{p.name}{!inShop(p) && <span className="ml-2"><Pill tone="warn">Hidden</Pill></span>}</span>
          <span className="block text-xs text-faint">{about.join(" · ")}</span>
        </span>
      </Link>
      <div className="min-w-0 flex-1 text-sm tabular-nums sm:w-36 sm:flex-none lg:w-44">
        <p className="text-strong">{priceText(p)}{p.discount_percent > 0 && <span className="ml-1.5 text-xs text-ok">−{p.discount_percent}%</span>}</p>
        <p className={p.stock <= 0 ? "text-bad" : p.stock <= 3 ? "text-warn" : "text-muted"}>{p.stock > 0 ? `${p.stock} left` : "Sold out"}</p>
      </div>
      <div className="flex gap-2">
        <IconButton label={`Edit ${p.name}`} icon={FiEdit2} {...edit} />
        <IconButton label={`See ${p.name} on the website`} icon={FiExternalLink} href={`/product/${p.slug}`} target="_blank" rel="noreferrer" />
        {knowsHidden && <IconButton label={p.is_published ? `Hide ${p.name} from the shop` : `Show ${p.name} in the shop`} icon={p.is_published ? FiEye : FiEyeOff} disabled={busy} onClick={() => publish.mutate()} />}
        <IconButton label={`Delete ${p.name}`} icon={FiTrash2} look="danger" disabled={busy} onClick={askRemove} />
      </div>
    </li>
  );
}
