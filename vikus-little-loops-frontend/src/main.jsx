import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import { AuthProvider } from "@/admin/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ToastProvider } from "@/context/ToastContext";
import { QuickViewProvider } from "@/context/QuickViewContext";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import { loadSnapshot } from "@/lib/snapshot";
import { preloadNextPages, preloadPage } from "@/pages";
import "./index.css";

// Pages generated at build time (scripts/prerender.mjs) carry their own
// <title>/meta tags for crawlers. React manages those tags from here on, so
// drop the build-time copies to avoid two titles after the first navigation.
document.querySelectorAll("head [data-prerender]").forEach((el) => el.remove());

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60_000,
      // The API may be waking up (502s for up to a minute), so keep trying.
      // A real answer such as "not found" is final.
      retry: (count, err) => !(err?.response?.status >= 400 && err.response.status < 500) && count < 9,
      retryDelay: (n) => Math.min(1000 * 2 ** n, 8000),
    },
  },
});

// Admin always works from live data only.
const isAdmin = window.location.pathname.startsWith("/admin");
const ready = isAdmin ? Promise.resolve() : Promise.all([loadSnapshot(), preloadPage(window.location.pathname)]);
ready.then(() => ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* Visitors who ask their device for less motion get fades instead of movement. */}
    <MotionConfig reducedMotion="user">
    {/* Only the animation features the shop uses (no drag or layout). Components import `m`, not `motion`. */}
    <LazyMotion features={domAnimation}>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <CustomerAuthProvider>
            <ToastProvider>
              <WishlistProvider>
                <CartProvider>
                  <QuickViewProvider>
                    <App />
                  </QuickViewProvider>
                </CartProvider>
              </WishlistProvider>
            </ToastProvider>
          </CustomerAuthProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
    </LazyMotion>
    </MotionConfig>
  </React.StrictMode>
));

if (!isAdmin) ready.then(preloadNextPages);
