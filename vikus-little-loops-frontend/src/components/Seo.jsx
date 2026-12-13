// React 19 hoists <title>/<meta>/<link> rendered anywhere into <head>,
// so this component just renders the tags for the current page.
// The build step (scripts/prerender.mjs) writes the same tags into each
// page's HTML for crawlers; main.jsx removes those copies once React starts.
import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from "@/lib/seoContent";

export default function Seo({ title, description, image, url, type = "website", noindex = false }) {
  // Titles that already carry the shop name are used as-is.
  const fullTitle = !title ? HOME_TITLE : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const desc = description || HOME_DESCRIPTION;
  const path = url || (typeof window !== "undefined" ? window.location.pathname : "/");
  const canonical = SITE_URL + (path === "/" ? "/" : path.replace(/\/+$/, ""));

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:locale" content="en_IN" />
      {image && <meta property="og:image" content={image} />}

      <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {image && <meta name="twitter:image" content={image} />}
    </>
  );
}
