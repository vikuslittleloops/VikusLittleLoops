import Html, { Blocks } from "@/components/Html";
import Seo from "@/components/Seo";
import { RETURNS, returnsNote } from "@/content/pages";
import { pageHeader } from "@/lib/blocks";

// Returns, refunds, cancelling and delivery times. The words are in content/pages.js;
// scripts/prerender.mjs writes the same page for search engines.
export default function ReturnPolicy() {
  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      <Seo title={RETURNS.title} description={RETURNS.description} url="/return-policy" />
      <Html html={pageHeader({ trail: [["Home", "/"], ["Return policy", ""]], eyebrow: "Our promise", h1: RETURNS.h1, intro: RETURNS.intro, note: returnsNote })} />
      <Blocks blocks={RETURNS.blocks} />
    </main>
  );
}
