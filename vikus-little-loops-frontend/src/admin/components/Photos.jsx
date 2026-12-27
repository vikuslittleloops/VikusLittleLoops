// Choosing, uploading and arranging photos.
import { useState } from "react";
import { FiImage, FiStar, FiUploadCloud, FiX } from "react-icons/fi";
import { errText, uploadImage } from "@/admin/lib/adminApi";
import { buttonClass, Thumb } from "@/admin/components/AdminUI";

/** Uploads photos one after the other. `onPhoto` gets each finished one ({ url, public_id }).
 * `track` is a setState that counts how many uploads are running in a form. */
export function useUpload(onPhoto, track) {
  const [state, setState] = useState({ at: 0, of: 0, problems: [] });
  const upload = async (files) => {
    const problems = [];
    track?.((n) => n + 1);
    for (const [i, file] of files.entries()) {
      setState({ at: i + 1, of: files.length, problems: [] });
      try {
        onPhoto(await uploadImage(file));
      } catch (e) {
        problems.push(`${file.name} was not uploaded. ${errText(e)}`);
      }
    }
    setState({ at: 0, of: 0, problems });
    track?.((n) => n - 1);
  };
  return { ...state, busy: state.at > 0, upload };
}

/** Where photos are chosen. */
export function UploadBox({ up, multiple = true, hint }) {
  const [over, setOver] = useState(false);
  const take = (list) => {
    const files = [...list].slice(0, multiple ? undefined : 1);
    if (files.length && !up.busy) up.upload(files);
  };
  return (
    <>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
        className={`grid place-items-center gap-2 rounded-xl border-2 border-dashed px-3 py-5 text-center ${over ? "border-accent bg-hover" : "border-field/60 bg-inset"}`}
      >
        <FiUploadCloud size={24} className="text-accent" aria-hidden="true" />
        <label className={`${buttonClass("soft")} ${up.busy ? "cursor-wait" : "cursor-pointer"}`}>
          {up.busy ? <span role="status">{up.of > 1 ? `Uploading ${up.at} of ${up.of}…` : "Uploading…"}</span> : multiple ? "Choose photos" : "Choose a photo"}
          <input
            type="file"
            accept="image/*"
            multiple={multiple}
            disabled={up.busy}
            className="sr-only"
            onChange={(e) => { take(e.target.files); e.target.value = ""; /* so the same photo can be chosen again */ }}
          />
        </label>
        <p className="text-xs text-faint">{hint}<span className="hidden sm:inline">{hint ? " " : ""}You can also drop {multiple ? "photos" : "a photo"} here.</span></p>
      </div>
      {up.problems.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-sm text-bad">{up.problems.map((p) => <li key={p}>{p}</li>)}</ul>
      )}
    </>
  );
}

const corner = "absolute top-1 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white hover:bg-black";

/** The chosen photos. `names`: what the first ones are used for. `onFirst`: moves a photo to the front. */
export function Photos({ photos, onRemove, onFirst, names = [], size = "h-28 w-28", className = "mt-3" }) {
  if (!photos.length) return null;
  return (
    <ul className={`flex flex-wrap gap-3 ${className}`}>
      {photos.map((url, i) => (
        <li key={`${url}${i}`} className={`relative ${size}`}>
          <Thumb src={url} className="h-full w-full rounded-xl border border-line" />
          {names[i] && <span className="absolute bottom-1 left-1 rounded-md bg-black/70 px-1.5 py-0.5 text-xs text-white">{names[i]}</span>}
          {onFirst && i > 0 && (
            <button type="button" onClick={() => onFirst(i)} aria-label={`Move photo ${i + 1} to the front`} title="Move to the front" className={`${corner} left-1`}><FiStar size={14} aria-hidden="true" /></button>
          )}
          <button type="button" onClick={() => onRemove(i)} aria-label={`Remove photo ${i + 1}`} title="Remove" className={`${corner} right-1`}><FiX size={15} aria-hidden="true" /></button>
        </li>
      ))}
    </ul>
  );
}

/** One small photo in a row of a form. Press it to choose or change the photo. */
export function PhotoSpot({ label, url, up, onRemove }) {
  return (
    <span className="relative h-10 w-10 shrink-0">
      <label
        title={url ? "Change the photo" : "Add a photo"}
        className={`grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-xl border text-muted hover:text-accent ${url ? "border-line" : "border-dashed border-field"}`}
      >
        {up.busy
          ? <span role="status" aria-label="Uploading…" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          : url ? <Thumb src={url} className="h-full w-full" /> : <FiImage size={17} aria-hidden="true" />}
        <input
          type="file"
          accept="image/*"
          aria-label={`Photo of ${label}`}
          disabled={up.busy}
          className="sr-only"
          onChange={(e) => { if (e.target.files.length) up.upload([...e.target.files]); e.target.value = ""; }}
        />
      </label>
      {url && !up.busy && (
        <button type="button" onClick={onRemove} aria-label={`Remove the photo of ${label}`} title="Remove the photo" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white hover:bg-black"><FiX size={12} aria-hidden="true" /></button>
      )}
    </span>
  );
}

export const without = (list, i) => list.filter((_, at) => at !== i);
export const toFront = (list, i) => [list[i], ...without(list, i)];
