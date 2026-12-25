import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { blocksHtml } from "@/lib/blocks";
import { useCatalog } from "@/lib/hooks";

/** Shows HTML made by lib/blocks.js. Its shop links open without a page reload. */
export default function Html({ html, className }) {
  const navigate = useNavigate();
  const onClick = (e) => {
    const href = e.target.closest("a")?.getAttribute("href");
    if (!href?.startsWith("/") || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };
  return <div className={className} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Written content (src/content/*) with today's prices, and its questions at the end. */
export function Blocks({ blocks, faqs, faqTitle = "Questions people ask", className = "mx-auto max-w-3xl" }) {
  const { data: products } = useCatalog();
  const html = useMemo(
    () => blocksHtml([...blocks, ...(faqs ? [["h2", faqTitle], ["faq", faqs]] : [])], products || []),
    [blocks, faqs, faqTitle, products]
  );
  return <Html html={html} className={className} />;
}
