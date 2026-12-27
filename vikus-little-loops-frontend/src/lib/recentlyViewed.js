const KEY = "vll_recently_viewed";
const MAX = 8;

/** The ids of the pieces looked at last, newest first. (Whole pieces were saved here before.) */
export function recentlyViewed() {
  try {
    return (JSON.parse(localStorage.getItem(KEY)) || []).map((x) => x?.id ?? x);
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(id) {
  localStorage.setItem(KEY, JSON.stringify([id, ...recentlyViewed().filter((x) => x !== id)].slice(0, MAX)));
}
