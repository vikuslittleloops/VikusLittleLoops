// Asks before typed changes are lost: by a link, the Back button, or closing the tab.
import { useEffect, useId } from "react";
import { useLocation } from "react-router-dom";

const ASK = "Some changes aren't saved yet. Leave this page without saving them?";
const unsaved = new Set(); // one entry for each form with changes
// "Back" can't be stopped, so the page gets a second place in the browser's
// history as soon as something changes. Back then lands here first, and we can ask.
let twice = false;

export const mayLeave = () => !unsaved.size || window.confirm(ASK);

/** In a form: is there anything to lose right now? */
export function useUnsaved(changed) {
  const id = useId();
  useEffect(() => {
    if (!changed) return undefined;
    unsaved.add(id);
    if (!twice) {
      window.history.pushState(window.history.state, "");
      twice = true;
    }
    return () => unsaved.delete(id);
  }, [changed, id]);
}

/** Once, around the whole panel. */
export function useAskBeforeLeaving() {
  const { pathname } = useLocation();
  useEffect(() => { twice = false; }, [pathname]);

  useEffect(() => {
    const onClose = (e) => { if (unsaved.size) e.preventDefault(); };
    const onClick = (e) => {
      const link = e.target.closest?.("a[href]");
      const stays = !link || link.target === "_blank" || link.origin !== window.location.origin || link.pathname === window.location.pathname;
      if (stays || !unsaved.size || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (window.confirm(ASK)) unsaved.clear();
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const onBack = () => {
      if (!twice) return;
      if (mayLeave()) { twice = false; unsaved.clear(); window.history.back(); }
      else window.history.pushState(window.history.state, "");
    };
    window.addEventListener("beforeunload", onClose);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("beforeunload", onClose);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onBack);
    };
  }, []);
}
