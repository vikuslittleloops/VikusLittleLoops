"""Rebuild the website's sitemap.xml from the live product list, and tell
search engines about pages that changed since the last run.

Run by .github/workflows/sitemap.yml. The file is rewritten only when the
catalogue changed: a product or category added, renamed or hidden, or a
product's price, description, stock or options edited, or the home page
texts and photos changed in the admin panel. Each rewrite is a
commit, and each commit makes Cloudflare rebuild the site, which regenerates
the search-friendly product pages (scripts/prerender.mjs) with the new details.
Unchanged runs make no commit. (That build also writes the sitemap visitors get,
with the real "last changed" day of every page; this file is its fallback.)

Usage: python make_sitemap.py path/to/sitemap.xml
"""
import hashlib
import json
import re
import sys
import time
import urllib.request
from datetime import date, datetime, timedelta, timezone

API = "https://vikus-little-loops-api.onrender.com/api"
SITE = "https://vikuslittleloops.com"
# Public on purpose: vikuslittleloops.com/<key>.txt holds the same key, which
# proves to Bing and others that this message comes from the website's owner.
INDEXNOW_KEY = "e00819bb0bd0b538d8fc27f118c08de7"
# Pages that don't come from the catalogue (see src/lib/seoContent.js: GIFTS, GUIDES).
STATIC = [("/", "1.0"), ("/shop", "0.9"), ("/collections", "0.8")] + [
    (f"/collections/{s}", "0.9") for s in (
        "valentines-day-gifts", "birthday-gifts", "gifts-for-her", "gifts-for-him",
        "gifts-under-500", "crochet-keychains", "crochet-sunflowers", "crochet-tulips")] + [
    ("/custom-order", "0.7"), ("/guides", "0.6")] + [
    (f"/guides/{s}", "0.7") for s in (
        "what-is-crochet", "crochet-price-in-india", "crochet-flowers-vs-real-flowers",
        "how-to-wash-crochet", "what-is-amigurumi")] + [("/about", "0.6"), ("/contact", "0.6")]
FIELDS = ("slug", "name", "price", "discount_percent", "short_description", "stock", "category", "images", "variants")


def get(path):
    # The free server may be waking up: allow a slow first answer and retry.
    for attempt in range(4):
        try:
            with urllib.request.urlopen(API + path, timeout=90) as r:
                return json.load(r)
        except Exception as exc:
            print(f"{path}: {exc} (attempt {attempt + 1})")
            time.sleep(15)
    raise SystemExit("API did not answer; sitemap left unchanged")


def tell_search_engines(hours=7):
    """IndexNow: Bing, Yandex and others then read the changed pages within hours.
    (Google doesn't take part; it reads the sitemap.) Never stops the script."""
    try:
        # Cloudflare turns Python's own browser name away.
        req = urllib.request.Request(f"{SITE}/sitemap.xml", headers={"User-Agent": "Mozilla/5.0 (compatible; sitemap-robot)"})
        with urllib.request.urlopen(req, timeout=60) as r:
            xml = r.read().decode()
        since = datetime.now(timezone.utc) - timedelta(hours=hours)
        changed = [loc for loc, when in re.findall(r"<loc>([^<]+)</loc><!-- changed: (\S+) \w+ -->", xml)
                   if datetime.fromisoformat(when.replace("Z", "+00:00")) > since]
        if not changed:
            print("No page changed since the last run")
            return
        body = json.dumps({"host": SITE.split("//")[1], "key": INDEXNOW_KEY,
                           "keyLocation": f"{SITE}/{INDEXNOW_KEY}.txt", "urlList": changed}).encode()
        req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                     headers={"Content-Type": "application/json; charset=utf-8"})
        with urllib.request.urlopen(req, timeout=60) as r:
            print(f"Told search engines about {len(changed)} changed pages (HTTP {r.status})")
    except Exception as exc:
        print(f"Couldn't tell search engines: {exc}")


def main(out):
    items, page = [], 1
    while True:
        r = get(f"/products?page={page}&page_size=100")
        items += r["items"]
        if page * r["page_size"] >= r["total"]:
            break
        page += 1
    if len(items) < 10:  # something is wrong upstream; never publish a near-empty sitemap
        raise SystemExit(f"Only {len(items)} products returned; sitemap left unchanged")

    used = {(i.get("category") or {}).get("slug") for i in items}
    cats = [c for c in (get("/categories") or []) if c.get("slug") in used]
    pages = (STATIC + [(f"/category/{c['slug']}", "0.8") for c in cats]
             + [(f"/product/{i['slug']}", "0.8") for i in items])
    new_locs = {SITE + p for p, _ in pages}

    # Fingerprint of everything shown on the generated pages.
    snapshot = json.dumps([{k: i.get(k) for k in FIELDS} for i in items] + cats + [get("/homepage")],
                          sort_keys=True, default=str)
    digest = hashlib.sha256(snapshot.encode()).hexdigest()[:16]

    try:
        old = open(out, encoding="utf-8").read()
    except FileNotFoundError:
        old = ""
    old_locs = set(re.findall(r"<loc>([^<]+)</loc>", old))
    old_digest = (re.search(r"<!-- catalogue:(\w+) -->", old) or [None, None])[1]
    if new_locs == old_locs and digest == old_digest:
        print(f"No change ({len(new_locs)} pages)")
        return

    today = date.today().isoformat()
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             f"<!-- catalogue:{digest} -->",
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    lines += [f"  <url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>"
              for p, pr in pages]
    lines.append("</urlset>")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Updated: {len(old_locs)} -> {len(new_locs)} pages "
          f"(+{len(new_locs - old_locs)} / -{len(old_locs - new_locs)}), catalogue {old_digest} -> {digest}")


if __name__ == "__main__":
    tell_search_engines()
    main(sys.argv[1])
