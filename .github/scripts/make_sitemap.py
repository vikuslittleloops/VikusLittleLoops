"""Rebuild the website's sitemap.xml from the live product list.

Run by .github/workflows/sitemap.yml. The file is rewritten only when the
catalogue changed: a product or category added, renamed or hidden, or a
product's price, description, stock or options edited. Each rewrite is a
commit, and each commit makes Cloudflare rebuild the site, which regenerates
the search-friendly product pages (scripts/prerender.mjs) with the new details.
Unchanged runs make no commit.

Usage: python make_sitemap.py path/to/sitemap.xml
"""
import hashlib
import json
import re
import sys
import time
import urllib.request
from datetime import date

API = "https://vikus-little-loops-api.onrender.com/api"
SITE = "https://vikuslittleloops.com"
STATIC = [("/", "1.0"), ("/shop", "0.9"), ("/about", "0.6"), ("/contact", "0.6"), ("/custom-order", "0.6")]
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
    snapshot = json.dumps([{k: i.get(k) for k in FIELDS} for i in items] + cats, sort_keys=True, default=str)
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
    main(sys.argv[1])
