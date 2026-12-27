// "Sizes, colours and other choices" in the product form. The rules behind it
// (prices, combinations, what is saved) are in src/admin/lib/choices.js.
import { useState } from "react";
import { FiArrowUp, FiDroplet, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { COLOURS, SIZES, combinations, hexFor, newValue, withList, withoutList } from "@/admin/lib/choices";
import { inr } from "@/admin/lib/format";
import { Button, Chip, Field, Heading, IconButton, Input, Panel } from "@/admin/components/AdminUI";
import { PhotoSpot, useUpload } from "@/admin/components/Photos";
import { afterDiscount } from "@/lib/money";

/** `form` and `set` are those of the product form; `track` counts running uploads. */
export function ChoiceLists({ form, set, track }) {
  const { lists } = form;
  const has = (kind) => lists.some((l) => l.kind === kind);
  const add = (kind) => set((f) => ({ lists: withList(f.lists, kind) }));
  return (
    <Panel>
      <Heading hint="Only if the shopper can choose something. Sizes and colours also work together.">Sizes, colours and other choices</Heading>
      <div className="space-y-4">
        {lists.map((list) => (
          <ChoiceList
            key={list.key}
            list={list}
            price={form.price}
            change={(patch) => set((f) => ({ lists: f.lists.map((l) => (l.key === list.key ? { ...l, ...patch(l) } : l)) }))}
            remove={() => set((f) => ({ lists: withoutList(f.lists, list.key) }))}
            track={track}
          />
        ))}
        <div className="flex flex-wrap gap-2">
          {!has("size") && <Button look="soft" icon={FiPlus} onClick={() => add("size")}>Add sizes</Button>}
          {!has("colour") && <Button look="soft" icon={FiPlus} onClick={() => add("colour")}>Add colours</Button>}
          <Button look="soft" icon={FiPlus} onClick={() => add("other")}>Add another choice</Button>
        </div>
        <Combinations form={form} set={set} />
      </div>
    </Panel>
  );
}

const KINDS = {
  size: { usual: SIZES, showUsual: "Usual sizes", more: "Another size", box: "Size", example: "for example 10 inch", all: "all sizes" },
  colour: { usual: COLOURS, showUsual: "Usual colours", more: "Another colour", box: "Colour", example: "for example Dusty pink", all: "all colours" },
  other: { usual: [], more: "Add an answer", box: "Answer", example: "for example Cotton", all: "this choice" },
};

function ChoiceList({ list, price, change, remove, track }) {
  const { values, adds } = list;
  const kind = KINDS[list.kind];
  const [usual, showUsual] = useState(!values.length);
  const taken = values.map((v) => v.name.trim().toLowerCase());
  const add = (name, hex) => change((l) => ({ values: [...l.values, newValue(name, hex)] }));
  const edit = (key, patch) => change((l) => ({ values: l.values.map((v) => (v.key === key ? { ...v, ...patch } : v)) }));
  const moveUp = (i) => change(({ values: v }) => ({ values: [...v.slice(0, i - 1), v[i], v[i - 1], ...v.slice(i + 1)] }));
  return (
    <section aria-label={list.name || "Another choice"} className="rounded-xl border border-line p-3 sm:p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        {list.kind === "other"
          ? <Field label="What does the shopper choose?" className="min-w-0 flex-1 sm:max-w-xs"><Input value={list.name} onChange={(name) => change(() => ({ name }))} required={values.length > 0} maxLength={60} autoFocus={!list.name} placeholder="Material, Style, Design…" /></Field>
          : <h3 className="self-center font-display text-base font-medium text-strong">{list.name}</h3>}
        <IconButton label={`Remove ${kind.all}`} icon={FiTrash2} onClick={() => { if (!values.length || window.confirm(`Remove ${kind.all} from this piece?`)) remove(); }} />
      </div>

      <div className="flex flex-wrap gap-2">
        {usual
          ? kind.usual.filter(([name]) => !taken.includes(name.toLowerCase())).map(([name, hex]) => <Chip key={name} dot={hex} onClick={() => add(name, hex)}>{name}</Chip>)
          : kind.showUsual && <Chip onClick={() => showUsual(true)}>{kind.showUsual}</Chip>}
        <Chip main onClick={() => add()}>{kind.more}</Chip>
      </div>

      {values.length > 0 && (
        <>
          <p className="mt-4 text-xs text-faint">
            {adds ? "+₹: fill in only what this one costs extra." : "₹: fill in only if this one has its own price. Empty: the normal price."} A photo is optional.
          </p>
          <ul className="mt-2 divide-y divide-line sm:divide-y-0">
            {values.map((v, i) => (
              <Value
                key={v.key}
                value={v}
                kind={list.kind}
                adds={adds}
                price={price}
                change={(patch) => edit(v.key, patch)}
                remove={() => change((l) => ({ values: l.values.filter((x) => x.key !== v.key) }))}
                moveUp={i > 0 ? () => moveUp(i) : undefined}
                track={track}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Value({ value: v, kind, adds, price, change, remove, moveUp, track }) {
  const up = useUpload((photo) => change({ image_url: photo.url, image_public_id: photo.public_id }), track);
  const name = v.name.trim() || "this one";
  // The dot follows the name until another colour is picked for it.
  const rename = (text) => change({ name: text, ...(kind === "colour" && v.hex === hexFor(v.name) && { hex: hexFor(text) }) });
  return (
    <li className="py-3 sm:py-1.5">
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:flex-1">
          {kind === "colour" && (
            <label title="The dot in the shop" className="relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-field text-muted" style={v.hex ? { background: v.hex } : undefined}>
              {!v.hex && <FiDroplet size={16} aria-hidden="true" />}
              <input type="color" aria-label={`Colour of the dot for ${name}`} value={v.hex || "#ffffff"} onChange={(e) => change({ hex: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          )}
          <Input aria-label={KINDS[kind].box} value={v.name} onChange={rename} required maxLength={60} autoFocus={!v.name} placeholder={KINDS[kind].example} className="min-w-0" />
        </div>
        <div className="relative min-w-0 flex-1 sm:w-32 sm:flex-none">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-muted" aria-hidden="true">{adds ? "+₹" : "₹"}</span>
          <Input type="number" min={adds ? "0" : "1"} step="0.01" aria-label={`${adds ? "Extra price" : "Price"} for ${name}`} value={v.money} onChange={(money) => change({ money })} placeholder={adds ? "0" : price} className={adds ? "!pl-10" : "!pl-7"} />
        </div>
        <PhotoSpot label={name} url={v.image_url} up={up} onRemove={() => change({ image_url: null, image_public_id: null })} />
        <IconButton label={`Move ${name} up`} icon={FiArrowUp} onClick={moveUp} disabled={!moveUp} />
        <IconButton label={`Remove ${name}`} icon={FiX} onClick={remove} />
      </div>
      {up.problems.map((problem) => <p key={problem} role="alert" className="mt-1.5 text-sm text-bad">{problem}</p>)}
    </li>
  );
}

/** With more than one list: all combinations, so the ones that aren't made can be left out. */
function Combinations({ form, set }) {
  const all = combinations(form);
  if (!all.length || all[0].values.length < 2) return null;
  const made = all.filter((c) => c.made).length;
  const tick = (key, on) => set((f) => ({ off: on ? f.off.filter((k) => k !== key) : [...f.off, key] }));
  return (
    <details className="rounded-xl border border-line text-sm">
      <summary className="cursor-pointer px-4 py-3">
        {made === all.length ? `Shoppers can order all ${made} combinations.` : `Shoppers can order ${made} of ${all.length} combinations.`} <span className="text-muted">If you don't make one of them, open this and untick it.</span>
      </summary>
      <ul className="grid max-h-96 gap-x-8 overflow-y-auto border-t border-line px-4 py-2 sm:grid-cols-2">
        {all.map((c) => (
          <li key={c.key}>
            <label className="flex cursor-pointer items-center gap-3 py-1.5">
              <input type="checkbox" checked={c.made} onChange={(e) => tick(c.key, e.target.checked)} className="h-5 w-5 shrink-0 accent-btn" />
              <span className={`min-w-0 flex-1 break-words ${c.made ? "" : "text-faint line-through"}`}>{c.values.map((v) => v.name.trim() || "…").join(", ")}</span>
              {c.cost > 0 && <span className={c.made ? "text-muted" : "text-faint line-through"}>{inr(afterDiscount(c.cost, Number(form.discount_percent)))}</span>}
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
