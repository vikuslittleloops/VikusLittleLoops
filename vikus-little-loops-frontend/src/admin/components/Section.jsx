// One block of the website's own texts or photos, saved by itself. Used on the
// Site Content and Homepage pages.
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FiSave } from "react-icons/fi";
import { updateHomepageSection } from "@/admin/lib/adminApi";
import { useUnsaved } from "@/admin/lib/unsaved";
import { Button, Heading, Panel, notify } from "@/admin/components/AdminUI";
import { Photos, UploadBox, toFront, useUpload, without } from "@/admin/components/Photos";

/**
 * The block called `key` in the database: `read(row)` turns it into what the form
 * edits, `write(value)` back into what is sent. Only what was changed here is
 * "not saved": saving another block never touches it.
 */
export function useSection(sections, key, read, write) {
  const qc = useQueryClient();
  const row = sections.find((s) => s.key === key);
  const saved = useMemo(() => read(row), [row]); // eslint-disable-line react-hooks/exhaustive-deps
  const [draft, setDraft] = useState(null); // null: as saved

  const save = useMutation({
    mutationFn: (value) => {
      const { content, ...rest } = write(value);
      return updateHomepageSection(key, { ...rest, content: { ...row?.content, ...content } });
    },
    onSuccess: (fresh, value) => {
      qc.setQueryData(["admin-homepage"], (list = []) => [...list.filter((s) => s.key !== key), fresh]);
      setDraft((d) => (d === value ? null : d)); // something typed meanwhile stays
      notify.ok("Saved. The website shows it within a few minutes.");
    },
    onError: notify.error,
  });

  return {
    value: draft ?? saved,
    changed: draft !== null && JSON.stringify(draft) !== JSON.stringify(saved),
    change: (fn) => setDraft((d) => fn(d ?? saved)),
    undo: () => setDraft(null),
    save: () => save.mutate(draft),
    saving: save.isPending,
  };
}

export function Section({ section: s, title, hint, busy, className, children }) {
  useUnsaved(s.changed || Boolean(busy));
  return (
    <Panel className={className} aria-label={title}>
      <Heading hint={hint}>{title}</Heading>
      {children}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button icon={FiSave} onClick={s.save} busy={s.saving} disabled={!s.changed || busy}>{s.saving ? "Saving…" : "Save"}</Button>
        {s.changed && !s.saving && <Button look="plain" onClick={s.undo}>Undo changes</Button>}
        {s.changed && !s.saving && <span className="text-sm text-warn">Not saved yet</span>}
      </div>
    </Panel>
  );
}

/** A block that is only a list of photos. */
export function PhotoSection({ sections, id, names, ...rest }) {
  const s = useSection(sections, id, (row) => row?.content?.photos || [], (photos) => ({ content: { photos } }));
  const up = useUpload((photo) => s.change((photos) => [...photos, photo.url]));
  return (
    <Section section={s} busy={up.busy} {...rest}>
      <UploadBox up={up} />
      <Photos photos={s.value} names={names} onRemove={(i) => s.change((p) => without(p, i))} onFirst={(i) => s.change((p) => toFront(p, i))} />
    </Section>
  );
}
