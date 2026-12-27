// The pieces every admin page is built from.
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { FiAlertTriangle, FiCheck, FiMoon, FiPlus, FiSun, FiX } from "react-icons/fi";
import { errText } from "@/admin/lib/adminApi";
import { setTheme } from "@/admin/theme";
import { img } from "@/lib/format";

// ---------------------------------------------------------------- layout
export function PageTitle({ title, subtitle, action }) {
  useEffect(() => { document.title = `${title} · Little Loops Admin`; }, [title]);
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-strong">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** A box. `flush`: its content goes right up to the edge (lists, tables). */
export function Panel({ flush, className = "", ...rest }) {
  return <section className={`rounded-2xl border border-line bg-panel ${flush ? "overflow-hidden" : "p-4 sm:p-5"} ${className}`} {...rest} />;
}

export function Heading({ children, hint, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div>
        <h2 className="font-display text-lg font-medium text-strong">{children}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ emoji = "🧶", text = "Nothing here yet.", children }) {
  return (
    <div className="grid place-items-center gap-3 px-4 py-16 text-center">
      <p className="text-5xl" aria-hidden="true">{emoji}</p>
      <p className="max-w-md font-serif text-lg text-muted">{text}</p>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- waiting, and when it fails
export function Spinner({ label = "Loading…" }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="grid place-items-center gap-4 px-4 py-24 text-center text-muted">
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-accent" />
      <span className="font-serif text-lg">{label}</span>
      {slow && <span className="max-w-xs text-sm">The server is waking up. This can take up to a minute.</span>}
    </div>
  );
}

export function Problem({ error, onRetry, busy, text }) {
  return (
    <div role="alert" className="grid place-items-center gap-4 px-4 py-16 text-center">
      <FiAlertTriangle size={30} className="text-warn" aria-hidden="true" />
      <p className="max-w-md">{text || errText(error)}</p>
      {onRetry && <Button onClick={onRetry} busy={busy}>Try again</Button>}
    </div>
  );
}

/** Shows `children(data)` once a query has its data; until then a loader, or
 * what went wrong. If only a later refresh fails, what is shown stays. */
export function Loaded({ query, children }) {
  if (query.data === undefined) {
    return query.isError ? <Problem error={query.error} onRetry={() => query.refetch()} busy={query.isFetching} /> : <Spinner />;
  }
  return (
    <>
      {query.isError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn/[0.12] px-4 py-3 text-sm text-warn">
          <span>This may be out of date: {errText(query.error)}</span>
          <Button look="plain" onClick={() => query.refetch()} busy={query.isFetching}>Try again</Button>
        </div>
      )}
      {children(query.data)}
    </>
  );
}

// ---------------------------------------------------------------- buttons
const LOOK = {
  main: "bg-btn text-white hover:bg-btnhover",
  soft: "bg-accent/[0.12] text-accent hover:bg-accent/20",
  plain: "border border-line text-body hover:bg-hover",
  good: "bg-ok/[0.12] text-ok hover:bg-ok/20",
  danger: "bg-bad/[0.12] text-bad hover:bg-bad/20",
};
export const buttonClass = (look = "main") =>
  `inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${LOOK[look]}`;

export function Button({ look, icon: Icon, busy, disabled, className = "", children, ...rest }) {
  const Tag = rest.to ? Link : "button";
  return (
    <Tag {...(rest.to ? {} : { type: "button", disabled: busy || disabled })} {...rest} className={`${buttonClass(look)} ${className}`}>
      {busy
        ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        : Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </Tag>
  );
}

/** A square button with only an icon. `label` is its name for everyone who can't see or guess the icon. */
export function IconButton({ label, icon: Icon, look = "plain", className = "", ...rest }) {
  const Tag = rest.to ? Link : rest.href ? "a" : "button";
  return (
    <Tag
      {...(Tag === "button" ? { type: "button" } : {})}
      {...rest}
      aria-label={label}
      title={label}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors disabled:opacity-40 ${LOOK[look]} ${className}`}
    >
      <Icon size={16} aria-hidden="true" />
    </Tag>
  );
}

/** A small button that adds something to a list. `dot`: shows this colour. `main`: the one for "something else". */
export function Chip({ dot, main, children, ...rest }) {
  return (
    <button type="button" {...rest} className={`inline-flex min-h-[2.25rem] items-center gap-2 rounded-full border px-3 text-sm transition-colors ${main ? "border-transparent bg-accent/[0.12] font-medium text-accent hover:bg-accent/20" : "border-line text-body hover:bg-hover"}`}>
      {dot
        ? <span className="h-4 w-4 shrink-0 rounded-full border border-field" style={{ background: dot }} aria-hidden="true" />
        : <FiPlus size={14} className="shrink-0 text-accent" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** A row of choices of which one is on, e.g. to filter a list: [[key, text, how many], ...]. */
export function Choices({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([key, text, count]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-[2.25rem] rounded-full border px-3.5 text-sm transition-colors ${value === key ? "border-btn bg-btn text-white" : "border-line text-muted hover:bg-hover"}`}
        >
          {text}{count !== undefined && <span className="ml-1.5">{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function ThemeSwitch() {
  const [theme, choose] = useState(() => document.documentElement.dataset.admin);
  return (
    <div role="group" aria-label="Look" className="flex shrink-0 rounded-full border border-line bg-inset p-0.5">
      {[["light", "Light", FiSun], ["dark", "Dark", FiMoon]].map(([key, text, Icon]) => (
        <button
          key={key}
          type="button"
          aria-pressed={theme === key}
          aria-label={`${text} mode`}
          title={`${text} mode`}
          onClick={() => { setTheme(key); choose(key); }}
          className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${theme === key ? "bg-btn text-white" : "text-muted hover:text-strong"}`}
        >
          <Icon size={15} aria-hidden="true" /> <span className="hidden sm:inline">{text}</span>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- forms
export const inputClass =
  "w-full rounded-xl border border-field bg-inset px-3.5 py-2.5 text-base text-strong transition-colors placeholder:text-faint focus:border-accent disabled:opacity-60 sm:text-sm";

/** A label, the box to fill in, and a hint (or what is wrong) below it. */
export function Field({ label, hint, error, className = "", children }) {
  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1.5 block text-[0.8rem] font-semibold text-muted">{label}</span>
        {children}
      </label>
      {error ? <p role="alert" className="mt-1.5 text-xs text-bad">{error}</p> : hint && <p className="mt-1.5 text-xs text-faint">{hint}</p>}
    </div>
  );
}

// Scrolling the page with the mouse over a number box would change the number.
const keepNumber = (e) => e.target.blur();
export const Input = ({ className = "", onChange, ...rest }) => (
  <input className={`${inputClass} ${className}`} onChange={(e) => onChange(e.target.value)} onWheel={rest.type === "number" ? keepNumber : undefined} {...rest} />
);
export const Area = ({ className = "", onChange, ...rest }) => <textarea className={`${inputClass} ${className}`} onChange={(e) => onChange(e.target.value)} {...rest} />;
export const Select = ({ className = "", onChange, options, ...rest }) => (
  <select className={`${inputClass} ${className}`} onChange={(e) => onChange(e.target.value)} {...rest}>
    {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
  </select>
);

export function Toggle({ label, hint, checked, onChange, disabled }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5 text-sm">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-px h-5 w-5 shrink-0 accent-btn" />
      <span>{label}{hint && <span className="block text-xs text-faint">{hint}</span>}</span>
    </label>
  );
}

// ---------------------------------------------------------------- small parts of lists
const TONE = {
  ok: "bg-ok/[0.12] text-ok", warn: "bg-warn/[0.12] text-warn", bad: "bg-bad/[0.12] text-bad",
  info: "bg-info/[0.12] text-info", violet: "bg-violet/[0.12] text-violet", accent: "bg-accent/[0.12] text-accent",
  plain: "bg-hover text-muted",
};
export function Pill({ tone = "plain", children }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONE[tone]}`}>{children}</span>;
}

const STATUS = {
  // orders
  pending: ["warn", "Pending"], confirmed: ["info", "Confirmed"], crafting: ["violet", "Crafting"],
  shipped: ["accent", "Shipped"], delivered: ["ok", "Delivered"], cancelled: ["bad", "Cancelled"],
  // payments
  unpaid: ["plain", "Not paid"], verifying: ["warn", "Checking"], paid: ["ok", "Paid"], failed: ["bad", "Failed"],
  // custom orders
  new: ["accent", "New"], reviewing: ["warn", "Reviewing"], quoted: ["info", "Quoted"],
  accepted: ["ok", "Accepted"], declined: ["bad", "Declined"], completed: ["ok", "Completed"],
};
export const statusName = (status) => STATUS[status]?.[1] || status;

/** Changes a status right in the list; it has the colour of the status it shows. */
export function StatusSelect({ label, value, options, onChange, busy }) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={busy}
      onChange={(e) => onChange(e.target.value)}
      className={`h-10 w-full shrink-0 cursor-pointer rounded-xl border-0 px-3 text-base font-medium disabled:opacity-60 sm:w-40 sm:text-sm ${TONE[STATUS[value]?.[0] || "plain"]}`}
    >
      {options.map((s) => <option key={s} value={s} className="bg-panel text-strong">{statusName(s)}</option>)}
    </select>
  );
}

export const StatusPill = ({ status }) => <Pill tone={STATUS[status]?.[0]}>{statusName(status)}</Pill>;

/** A small photo, or a ball of yarn when there is none or it can't be loaded. */
export function Thumb({ src, className = "h-11 w-11 rounded-lg" }) {
  const [broken, setBroken] = useState(null);
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden bg-accent/10 ${className}`}>
      {src && broken !== src
        ? <img src={img(src, 200)} alt="" loading="lazy" onError={() => setBroken(src)} className="h-full w-full object-cover" />
        : <span aria-hidden="true">🧶</span>}
    </span>
  );
}

// ---------------------------------------------------------------- short messages at the bottom of the screen
let messages = [];
const listeners = new Set();
const show = (list) => { messages = list; listeners.forEach((f) => f()); };
const say = (good, text) => {
  const id = Date.now() + Math.random();
  show([...messages.filter((m) => m.text !== text), { id, good, text }].slice(-3));
  setTimeout(() => show(messages.filter((m) => m.id !== id)), good ? 4500 : 12000);
};
export const notify = { ok: (text) => say(true, text), error: (err) => say(false, typeof err === "string" ? err : errText(err)) };

export function Messages() {
  const list = useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => messages);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] grid justify-items-center gap-2">
      {list.map((m) => (
        <div key={m.id} role={m.good ? "status" : "alert"} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl border border-line bg-panel py-2 pl-4 pr-2 text-sm text-strong shadow-2xl">
          {m.good ? <FiCheck size={18} className="shrink-0 text-ok" aria-hidden="true" /> : <FiAlertTriangle size={18} className="shrink-0 text-bad" aria-hidden="true" />}
          <span className="py-1">{m.text}</span>
          <button type="button" aria-label="Close message" onClick={() => show(messages.filter((x) => x.id !== m.id))} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-hover"><FiX size={16} aria-hidden="true" /></button>
        </div>
      ))}
    </div>
  );
}
