import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import { AuthProvider } from "@/admin/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ToastProvider } from "@/context/ToastContext";
import { QuickViewProvider } from "@/context/QuickViewContext";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import "./index.css";

// Pages generated at build time (scripts/prerender.mjs) carry their own
// <title>/meta tags for crawlers. React manages those tags from here on, so
// drop the build-time copies to avoid two titles after the first navigation.
document.querySelectorAll("head [data-prerender]").forEach((el) => el.remove());

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 60_000 } },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* Visitors who ask their device for less motion get fades instead of movement. */}
    <MotionConfig reducedMotion="user">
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
    </MotionConfig>
  </React.StrictMode>
);
