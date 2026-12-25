// React 19 hoists <title>/<meta>/<link> rendered anywhere into <head>,
// so this component just renders the tags for the current page.
// The build step (scripts/prerender.mjs) writes the same tags into each page's
// HTML for crawlers. Those copies go only once React's own tags are in place,
// so the page is never without a title or canonical address.
import { useLayoutEffect } from "react";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from "@/lib/seoContent";

export const dropBuildTags = () => document.querySelectorAll("head [data-prerender]").forEach((el) => el.remove());

export default function Seo({ title, description, image, url, type = "website", noindex = false }) {
  useLayoutEffect(dropBuildTags, []);

  // Titles that already carry the shop name are used as-is.
  const fullTitle = !title ? HOME_TITLE : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const desc = description || HOME_DESCRIPTION;
  const shareImage = image ? (image.startsWith("http") ? image : SITE_URL + image) : `${SITE_URL}/og-image.jpg`;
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
      <meta property="og:image" content={shareImage} />
      {!image && <meta property="og:image:width" content="1200" />}
      {!image && <meta property="og:image:height" content="630" />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={shareImage} />
    </>
  );
}
