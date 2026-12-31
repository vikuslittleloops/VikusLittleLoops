import { Suspense, lazy, useEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, m as motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ScrollWidgets from "@/components/ui/ScrollWidgets";
import Seo from "@/components/Seo";
import { PAGES } from "@/pages";
import { MOVED } from "@/content/moved";
// The admin panel loads only when someone opens /admin, so shoppers never download it.
const AdminApp = lazy(() => import("@/admin/AdminApp"));
import CartDrawer from "@/components/cart/CartDrawer";

// The page arrives with its first view already drawn (scripts/prerender.mjs).
// Then the entrance animations are skipped once, or the page would blink out
// and fade back in. Later pages animate as usual.
const alreadyDrawn = !!document.querySelector("#root [data-page]");

// Start every page at the top, at once (the site's smooth scrolling would glide there slowly).
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  return null;
}


function PageLoading() {
  return (
    <main className="grid min-h-screen place-items-center" aria-busy="true" aria-label="Loading">
      <span className="h-12 w-12 animate-spin rounded-full border-2 border-blush-300 border-t-blush-500" />
    </main>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  if (MOVED[location.pathname]) return <Navigate to={MOVED[location.pathname] + location.search} replace />;
  // Fade in only: waiting for the old page to fade out first delayed every
  // click, and could get stuck when a page redirects while it is loading.
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <Suspense fallback={<PageLoading />}>
        <Routes location={location}>
          {PAGES.map(([path, Page, privateTitle]) => (
            <Route key={path} path={path} element={<>{privateTitle && <Seo title={privateTitle} noindex />}<Page /></>} />
          ))}
        </Routes>
      </Suspense>
    </motion.div>
  );
}

export default function App() {
  const { pathname } = useLocation();

  // Admin runs as its own app — no storefront chrome.
  if (pathname.startsWith("/admin")) {
    return (
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<div className="grid min-h-screen place-items-center">Loading admin…</div>}><AdminApp /></Suspense>} />
      </Routes>
    );
  }

  return (
    <AnimatePresence initial={!alreadyDrawn}>
      <div key="site">
        <ScrollToTop />
        <Navbar />
        <AnimatedRoutes />
        <Footer />
        <ScrollWidgets />
        <CartDrawer />
      </div>
    </AnimatePresence>
  );
}
