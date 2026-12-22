import { lazy, useState } from "react";

// Each page's code is its own file, downloaded when the page is needed. A page
// that is already downloaded renders at once, without a loading flash.
export function lazyPage(load) {
  let Loaded = null;
  let pending = null;

  const preload = () => {
    pending ??= load().then(
      (m) => { Loaded = m.default; return m; },
      (err) => {
        pending = null; // allow another try
        throw err;
      }
    );
    return pending;
  };

  const Lazy = lazy(() => preload().catch(reloadOnce));

  function Page() {
    // Picked once per visit to the page, so it never restarts halfway through.
    const [Component] = useState(() => Loaded || Lazy);
    return <Component />;
  }
  Page.preload = preload;
  return Page;
}

// After a site update, a tab left open still asks for the old files, which are
// gone. Refreshing once picks up the new version.
function reloadOnce(err) {
  const KEY = "vll_reloaded_at";
  let last = 0;
  try { last = Number(sessionStorage.getItem(KEY)) || 0; } catch { /* storage blocked */ }
  if (Date.now() - last < 60_000) throw err;
  try { sessionStorage.setItem(KEY, String(Date.now())); } catch { throw err; }
  window.location.reload();
  return new Promise(() => {}); // keep the loading state until the refresh
}
